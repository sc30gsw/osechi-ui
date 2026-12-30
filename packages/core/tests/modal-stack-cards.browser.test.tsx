import type { JSX } from "@solidjs/web";
import { createSignal, flush, For, omit } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { commands, page, userEvent } from "vite-plus/test/browser";
import type { ModalProps, ModalStackProps } from "#/src/index.ts";
import { atRest, ended, framesDrawn, heldPartway } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Drawer, Modal, ScrollArea } = library;

await linkLibraryStylesheets();

const found = { width: window.innerWidth, height: window.innerHeight };

let gate: SolidDiagnosticsGate;

beforeEach(async () => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
  await page.viewport(1000, 800);
});

afterEach(async () => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  await page.viewport(found.width, found.height);
  expect(gate.finishDescribed()).toEqual([]);
});

const tall = (height: number) => () => <div style={{ height: `${height}px` }} />;

type Shown = Omit<Partial<ModalProps>, "children"> & { readonly children?: () => JSX.Element };

function stackOf(modals: Readonly<Record<string, Shown>>, given: Partial<ModalStackProps> = {}) {
  const names = Object.keys(modals);
  const [stackProps, setStackProps] = createSignal<Partial<ModalStackProps>>(given);
  const [open, setOpen] = createSignal<readonly string[]>([]);
  const close = (name: string) => setOpen((all) => all.filter((each) => each !== name));
  shown(() => (
    <Modal.Stack {...stackProps()}>
      <For each={names}>
        {(name) => (
          <Modal
            label={name}
            opened={open().includes(name)}
            onClose={() => close(name)}
            {...omit(modals[name], "children")}
            data-modal={name}
          >
            {modals[name].children?.()}
          </Modal>
        )}
      </For>
    </Modal.Stack>
  ));
  const after = async (change: () => void) => {
    change();
    flush();
    await atRest();
  };
  return {
    open: async (...opened: readonly string[]) => {
      for (const name of opened) await after(() => setOpen((all) => [...all, name]));
    },
    openNow: (name: string) => {
      setOpen((all) => [...all, name]);
      flush();
    },
    closeNow: (...closed: readonly string[]) => {
      for (const name of closed) close(name);
      flush();
    },
    close: (...closed: readonly string[]) =>
      after(() => {
        for (const name of closed) close(name);
      }),
    setProps: (next: Partial<ModalStackProps>) => after(() => setStackProps(next)),
    opened: () => open(),
  };
}

function dialog(name: string): HTMLElement {
  const named = document.querySelector<HTMLElement>(`[data-modal="${name}"] [role=dialog]`);
  if (named === null) throw new Error(`the page has no Modal ${name}.`);
  return named;
}

function overlay(name: string): HTMLElement {
  const root = dialog(name).parentElement;
  const drawn = root?.querySelector<HTMLElement>("[data-slot=dialog-backdrop]");
  if (drawn === null || drawn === undefined) throw new Error(`${name} has no overlay.`);
  return drawn;
}

const box = (name: string) => dialog(name).getBoundingClientRect();

const inSight = (element: HTMLElement) =>
  element.matches(":popover-open") &&
  element.checkVisibility({ visibilityProperty: true, opacityProperty: true });

const sizeOf = (name: string) => [dialog(name).offsetWidth, dialog(name).offsetHeight];

const step = { up: 9, smaller: 14 } as const;

function expectCard(name: string, top: string, depth: number) {
  const card = box(name);
  const front = box(top);
  expect(inSight(dialog(name)), `${name} is in sight`).toBe(true);
  expect(front.top - card.top, `the strip of ${name}`).toBeCloseTo(step.up * depth, 0);
  expect(card.width, `the width of ${name}`).toBeLessThanOrEqual(
    front.width - step.smaller * depth + 0.5,
  );
  expect(card.height, `the height of ${name}`).toBeLessThanOrEqual(
    front.height - step.smaller * depth + 0.5,
  );
  expect(card.left + card.width / 2, `the middle of ${name}`).toBeCloseTo(
    front.left + front.width / 2,
    0,
  );
}

const placements: readonly (readonly [string, number, Shown])[] = [
  ["in the middle of a wide page", 1000, {}],
  ["at the bottom of a narrow page", 390, {}],
  ["below the top of a wide page", 1000, { yOffset: 60 }],
  ["below the top of a narrow page", 390, { centered: false }],
  ["with centered on a narrow page", 390, { centered: true, yOffset: 40 }],
];

test.each(placements)(
  "%s each covered Modal keeps the same strip in sight over the top one, whether it is taller or shorter, wider or narrower",
  async (_name, width, given) => {
    await page.viewport(width, 800);
    const stack = stackOf({
      "a long one": { ...given, size: "xl", children: tall(2000) },
      "a short one": { ...given, size: 200, children: tall(10) },
      "the top one": { ...given, size: "sm", children: tall(300) },
    });
    await stack.open("a long one", "a short one", "the top one");
    expectCard("a short one", "the top one", 1);
    expectCard("a long one", "the top one", 2);
    expect(box("a long one").width, "as wide as it may be").toBeCloseTo(
      box("the top one").width - 2 * step.smaller,
      0,
    );
  },
);

const plain = (names: readonly string[]) =>
  Object.fromEntries(names.map((name) => [name, { children: tall(200) }]));

test("Modals deeper than maxDepth are hidden, 5 unless given, and one comes into sight as the one over it closes", async () => {
  const names = ["one", "two", "three", "four", "five", "six", "seven"];
  const stack = stackOf(plain(names));
  const seen = () => names.filter((name) => inSight(dialog(name)));
  await stack.open(...names);
  expect(seen()).toEqual(names.slice(1));
  await stack.setProps({ maxDepth: 2 });
  expect(seen()).toEqual(["five", "six", "seven"]);
  await stack.close("seven");
  expect(seen()).toEqual(["four", "five", "six"]);
  expectCard("four", "six", 2);
  await stack.setProps({ maxDepth: 0 });
  expect(seen()).toEqual(["six"]);
});

test("with withStackTransform off only the top Modal is in sight, and the ones under it keep their size", async () => {
  const stack = stackOf(plain(["one", "two", "three"]), { withStackTransform: false });
  await stack.open("one");
  const alone = sizeOf("one");
  await stack.open("two", "three");
  const seen = () => ["one", "two", "three"].filter((name) => inSight(dialog(name)));
  expect(seen()).toEqual(["three"]);
  expect(sizeOf("one")).toEqual(alone);
  await stack.close("three");
  expect(seen()).toEqual(["two"]);
  await stack.setProps({ withStackTransform: true });
  expectCard("one", "two", 1);
});

test("a covered Modal is inert also under a top one that does not trap the focus, and keeps its text, its scroll and its nested scroll", async () => {
  const stack = stackOf({
    form: {
      size: "xl",
      children: () => (
        <>
          <input aria-label="Name" />
          <p>{"Some words that wrap when the card is narrow. ".repeat(80)}</p>
          <div data-testid="nested" style={{ height: "100px", overflow: "auto" }}>
            {tall(500)()}
          </div>
          {tall(900)()}
        </>
      ),
    },
    top: { size: "xs", trapFocus: false, children: () => <button>Fine</button> },
  });
  await stack.open("form");
  const field = page.getByRole("textbox", { name: "Name" }).element() as HTMLInputElement;
  const nested = document.querySelector<HTMLElement>("[data-testid=nested]");
  if (nested === null) throw new Error("the form has no nested scroller.");
  await userEvent.type(field, "abc");
  dialog("form").scrollTop = 333;
  nested.scrollTop = 77;
  await framesDrawn();
  const before = sizeOf("form");
  const lines = nested.offsetWidth;
  await stack.open("top");
  expect(dialog("form").inert, "inert").toBe(true);
  expect(sizeOf("form")[0], "the width of the card").toBeLessThan(before[0] ?? 0);
  expect(nested.offsetWidth, "the width of its text").toBe(lines);
  field.focus({ preventScroll: true });
  expect(document.activeElement === field, "the covered field takes the focus").toBe(false);
  await stack.close("top");
  expect(dialog("form").inert, "inert").toBe(false);
  expect(sizeOf("form")).toEqual(before);
  expect([field.value, dialog("form").scrollTop, nested.scrollTop]).toEqual(["abc", 333, 77]);
  await expect.poll(() => dialog("form").contains(document.activeElement)).toBe(true);
});

test("a press on the strip of a covered Modal reaches nothing in it and closes the top one", async () => {
  const stack = stackOf(plain(["one", "two"]));
  await stack.open("one", "two");
  const { left, width, top } = box("one");
  const pressed: EventTarget[] = [];
  const hears = (event: Event) => pressed.push(...event.composedPath());
  window.addEventListener("pointerdown", hears, { capture: true });
  await userEvent.click(document.documentElement, {
    position: { x: left + width / 2, y: top + 4 },
    force: true,
  });
  window.removeEventListener("pointerdown", hears, { capture: true });
  await atRest();
  expect(pressed.length).toBeGreaterThan(0);
  expect(pressed.includes(dialog("one"))).toBe(false);
  expect(stack.opened()).toEqual(["one"]);
});

test("one overlay stays behind the whole stack and does not fade as Modals come, go and leave from the bottom, and fades with the last ones", async () => {
  const names = ["one", "two", "three"];
  const stack = stackOf(plain(names));
  const dims = () => names.filter((name) => inSight(overlay(name)));
  const fading = () =>
    names.filter(
      (name) =>
        overlay(name).checkVisibility({ visibilityProperty: true }) &&
        overlay(name).getAnimations().length > 0,
    );
  stack.openNow("one");
  await expect.poll(fading).toEqual(["one"]);
  await atRest();
  for (const change of [
    () => stack.openNow("two"),
    () => stack.openNow("three"),
    () => stack.closeNow("three"),
    () => stack.openNow("three"),
    () => stack.closeNow("one"),
  ]) {
    change();
    for (let frame = 0; frame < 5; frame += 1) {
      expect(fading(), "overlays that fade").toEqual([]);
      expect(dims().length, "overlays drawn").toBe(1);
      await framesDrawn(1);
    }
    await atRest();
  }
  expect(dims()).toEqual(["two"]);
  stack.closeNow("two", "three");
  await expect.poll(fading).toEqual(["two"]);
  await atRest();
  expect(dims()).toEqual([]);
});

test("as the top Modal closes, the one under it grows back to its full size, and the third one already goes to where it will be", async () => {
  const stack = stackOf({
    one: { size: "lg", children: tall(250) },
    two: { size: "md", children: tall(400) },
    three: { size: "xs", children: tall(60) },
  });
  await stack.open("one", "two");
  const [alone, under] = [sizeOf("two"), sizeOf("one")];
  await stack.open("three");
  expectCard("two", "three", 1);
  stack.closeNow("three");
  await heldPartway(dialog("two"), 0.05);
  const [width, height] = sizeOf("two");
  expect(height).toBeLessThan(alone[1]);
  expect(width).toBeLessThan(alone[0]);
  await ended(document);
  await atRest();
  expect(sizeOf("two")).toEqual(alone);
  expect(sizeOf("one")).toEqual(under);
  expect(getComputedStyle(dialog("two")).overflowY).toBe("auto");
});

test("a Modal hidden under others stays hidden as it leaves with a transition that changes no opacity", async () => {
  const slides = { transition: "slide-left", exitDuration: 5000 } as const;
  const stack = stackOf(
    {
      one: { children: tall(200), transitionProps: slides },
      two: { children: tall(200), transitionProps: slides },
    },
    { withStackTransform: false },
  );
  await stack.open("one", "two");
  stack.closeNow("one", "two");
  await framesDrawn(2);
  expect(dialog("one").matches(":popover-open"), "still leaves").toBe(true);
  expect([inSight(dialog("one")), inSight(dialog("two"))]).toEqual([false, true]);
});

test("Modals that close together keep their size and their place and leave together", async () => {
  const names = ["one", "two", "three", "four"];
  const stack = stackOf(plain(names), { maxDepth: 2 });
  await stack.open(...names);
  const look = () =>
    names.map((name) => [...sizeOf(name), getComputedStyle(dialog(name)).translate]);
  const before = look();
  stack.closeNow(...names);
  for (const name of names.slice(1)) await heldPartway(dialog(name));
  expect(look()).toEqual(before);
  expect(names.filter((name) => inSight(dialog(name)))).toEqual(names.slice(1));
  await ended(document);
  await atRest();
  expect(names.filter((name) => dialog(name).matches(":popover-open"))).toEqual([]);
  await stack.open("one");
  expect(dialog("one").inert).toBe(false);
  expect(getComputedStyle(dialog("one")).translate).toBe("none");
});

test("a Modal opened again while it still leaves comes in on top of the ones opened after it", async () => {
  const stack = stackOf({
    one: { children: tall(200), transitionProps: { duration: 250, exitDuration: 5000 } },
    two: { children: tall(200) },
  });
  await stack.open("one", "two");
  stack.closeNow("one");
  await framesDrawn(1);
  expect(dialog("one").matches(":popover-open"), "still leaves").toBe(true);
  await stack.open("one");
  expectCard("two", "one", 1);
  for (const each of document.querySelectorAll<HTMLElement>("[inert]")) each.inert = false;
  const at = document.elementFromPoint(500, 400);
  expect(at !== null && dialog("one").contains(at), "one is in front").toBe(true);
  expect(inSight(overlay("two"))).toBe(true);
  expect(inSight(overlay("one"))).toBe(false);
});

test("a full screen Modal does not move or shrink under another one, and is inert", async () => {
  const stack = stackOf({
    full: { fullScreen: true, children: tall(100) },
    top: { children: tall(100) },
  });
  await stack.open("full", "top");
  const { left, top, width, height } = box("full");
  expect([left, top, width, height]).toEqual([0, 0, 1000, 800]);
  expect(dialog("full").inert).toBe(true);
});

test("the cards follow the size of the top Modal while it changes", async () => {
  const [height, setHeight] = createSignal(100);
  const stack = stackOf({
    under: { children: tall(500) },
    top: { children: () => <div style={{ height: `${height()}px` }} /> },
  });
  await stack.open("under", "top");
  expectCard("under", "top", 1);
  const small = box("under").height;
  setHeight(400);
  flush();
  await atRest();
  expectCard("under", "top", 1);
  expect(box("under").height).toBeGreaterThan(small + 200);
  await page.viewport(390, 700);
  await atRest();
  expectCard("under", "top", 1);
});

test("with reduced motion the cards take their place at once", async () => {
  await commands.emulateReducedMotion(true);
  try {
    const stack = stackOf({ one: { children: tall(300) }, two: { children: tall(50) } });
    await stack.open("one");
    const alone = sizeOf("one");
    const moving = () => dialog("one").getAnimations().length;
    stack.openNow("two");
    await expect.poll(() => dialog("one").inert).toBe(true);
    await framesDrawn();
    expect(moving()).toBe(0);
    expectCard("one", "two", 1);
    stack.closeNow("two");
    await framesDrawn();
    expect(moving()).toBe(0);
    expect(sizeOf("one")).toEqual(alone);
    expect(getComputedStyle(dialog("one")).overflowY).toBe("auto");
  } finally {
    await commands.emulateReducedMotion(false);
  }
});

test("a Modal over another one slides up onto it, one that is alone settles in place, and one with a transition of its own keeps it", async () => {
  const outOf = (name: string) =>
    getComputedStyle(dialog(name)).getPropertyValue("--layer-out-transform").trim();
  const stack = stackOf({
    one: { children: tall(100) },
    two: { children: tall(100) },
    own: { children: tall(100), transitionProps: { transition: "slide-left", duration: 40 } },
  });
  await stack.open("one");
  expect(outOf("one")).toBe("scale(0.95)");
  await stack.open("two");
  expect(outOf("two")).toBe("translateY(50px)");
  await stack.open("own");
  expect(outOf("own")).toBe("translateX(100%)");
  await stack.close("two", "own");
  expect(outOf("one")).toBe("scale(0.95)");
});

test("a scrollAreaComponent under another Modal keeps its scroll", async () => {
  const stack = stackOf({
    area: { size: "xl", scrollAreaComponent: ScrollArea.Autosize, children: tall(3000) },
    top: { size: "xs", children: tall(20) },
  });
  await stack.open("area");
  const viewport = [...dialog("area").querySelectorAll<HTMLElement>("*")].find(
    (each) =>
      each.scrollHeight > each.clientHeight + 1000 &&
      getComputedStyle(each).overflowY !== "visible",
  );
  if (viewport === undefined) throw new Error("the area does not scroll.");
  viewport.scrollTop = 400;
  await stack.open("top");
  await stack.close("top");
  expect(viewport.scrollTop).toBe(400);
});

test("a Drawer written in a Modal.Stack is no member of it", async () => {
  const [open, setOpen] = createSignal(false);
  const stack = stackOf({
    one: {
      children: () => (
        <>
          {tall(100)()}
          <Drawer opened={open()} onClose={() => setOpen(false)} label="drawer">
            Body
          </Drawer>
        </>
      ),
    },
  });
  await stack.open("one");
  const alone = sizeOf("one");
  setOpen(true);
  flush();
  await atRest();
  expect(sizeOf("one")).toEqual(alone);
  expect(getComputedStyle(dialog("one")).translate).toBe("none");
});
