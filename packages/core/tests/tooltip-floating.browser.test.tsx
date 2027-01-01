import { createSignal, Errored, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { TooltipFloatingProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import {
  library,
  pointerRestsAway,
  pointerRestsOn,
  shown,
  stateOf,
} from "#/tests/tooltip-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { DirectionProvider, Tooltip } = library;

let gate: SolidDiagnosticsGate;

beforeEach(async () => {
  await pointerRestsAway();
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

type Given = Partial<TooltipFloatingProps>;

const target = { left: 100, top: 100, width: 200, height: 200 };

function floatingPage(given: Given = {}, dir: "ltr" | "rtl" = "ltr") {
  const [props, setProps] = createSignal(given);
  const page = shown(() => (
    <DirectionProvider initialDirection={dir} detectDirection={false}>
      <Tooltip.Floating label="Drop here" data-testid="tooltip" {...props()}>
        <button
          data-testid="target"
          style={{
            position: "absolute",
            left: `${target.left}px`,
            top: `${target.top}px`,
            width: `${target.width}px`,
            height: `${target.height}px`,
          }}
          type="button"
        >
          Area
        </button>
      </Tooltip.Floating>
    </DirectionProvider>
  ));
  return {
    ...page,
    ...stateOf(page.find),
    setProps: (next: Given) => {
      setProps((held) => ({ ...held, ...next }));
      flush();
    },
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

async function pointAt(element: HTMLElement, x: number, y: number) {
  let pointer = { x: Number.NaN, y: Number.NaN };
  const heard = new AbortController();
  element.addEventListener(
    "mousemove",
    ({ clientX, clientY }) => {
      pointer = { x: clientX, y: clientY };
    },
    heard,
  );
  await userEvent.hover(element, { position: { x, y } });
  await atRest();
  heard.abort();
  return pointer;
}

const boxOf = (element: Element) => element.getBoundingClientRect();
const centreOf = (element: HTMLElement) => boxOf(element).left + element.offsetWidth / 2;

test("it shows beside the pointer on the target, moves with it, and hides as the pointer leaves", async () => {
  using page = floatingPage();
  expect(page.isOpen()).toBe(false);
  for (const [x, y] of [
    [20, 30],
    [90, 120],
  ] as const) {
    const pointer = await pointAt(page.get("target"), x, y);
    await page.opens();
    const { left, top, height } = boxOf(page.get("tooltip"));
    expect(left - pointer.x).toBeCloseTo(10, -0.01);
    expect(top + height / 2 - pointer.y).toBeCloseTo(0, -0.01);
  }
  await pointerRestsAway();
  await page.closes();
});

test("position and offset say where it is from the pointer, and right stays right in a right-to-left provider", async () => {
  using page = floatingPage({ position: "bottom", offset: 24 }, "rtl");
  const pointer = await pointAt(page.get("target"), 100, 60);
  const below = boxOf(page.get("tooltip"));
  expect(below.top - pointer.y).toBeCloseTo(24, -0.01);
  expect(centreOf(page.get("tooltip")) - pointer.x).toBeCloseTo(0, -0.01);
  page.setProps({ position: "right" });
  expect(boxOf(page.get("tooltip")).left - pointer.x).toBeCloseTo(24, -0.01);
});

test("a tooltip whose width is no whole number of pixels is as near the pointer as whole pixels allow", async () => {
  for (const w of [100.6, 101.4, 102.6, 103.4]) {
    using page = floatingPage({ position: "bottom", w });
    const pointer = await pointAt(page.get("target"), 100, 60);
    const { left, width } = boxOf(page.get("tooltip"));
    expect(width).toBeCloseTo(w, 1);
    expect(Math.abs(left + width / 2 - pointer.x)).toBeLessThanOrEqual(0.51);
  }
});

test("it slides back to stay five pixels inside the page", async () => {
  using page = floatingPage({ position: "left", label: "A long text that has no room there" });
  await pointAt(page.get("target"), 5, 60);
  expect(boxOf(page.get("tooltip")).left).toBe(5);
});

test("Escape hides it with the pointer still, and it comes back only as the pointer enters again", async () => {
  using page = floatingPage();
  await pointAt(page.get("target"), 50, 50);
  await page.opens();
  await userEvent.keyboard("{Escape}");
  await page.closes();
  await pointAt(page.get("target"), 80, 80);
  expect(page.isOpen()).toBe(false);
  await pointerRestsAway();
  await pointAt(page.get("target"), 50, 50);
  await page.opens();
});

test("the focus shows nothing, and the target says nothing of the tooltip", async () => {
  using page = floatingPage();
  page.get("target").focus();
  await atRest();
  expect(page.isOpen()).toBe(false);
  await pointerRestsOn(page.get("target"));
  await page.opens();
  expect(page.get("target").hasAttribute("aria-describedby")).toBe(false);
  expect(page.get("tooltip").hasAttribute("role")).toBe(false);
});

test("disabled hides it, and what the pointer did while it was off still counts", async () => {
  using page = floatingPage({ disabled: true });
  await pointAt(page.get("target"), 50, 50);
  expect(page.isOpen()).toBe(false);
  page.setProps({ disabled: false });
  await page.opens();
  page.setProps({ disabled: true });
  await page.closes();
});

test("the pointer goes through it to what is under it", async () => {
  using page = floatingPage({ offset: -20 });
  const pointer = await pointAt(page.get("target"), 60, 60);
  await page.opens();
  expect(document.elementFromPoint(pointer.x, pointer.y)).toBe(page.get("target"));
});

test("a child that is no element is refused with what to give", () => {
  using page = shown(() => (
    <Errored fallback={(error) => <p data-testid="said">{String(error())}</p>}>
      <Tooltip.Floating label="Text">Only text</Tooltip.Floating>
    </Errored>
  ));
  expect(page.get("said").textContent).toContain("Tooltip.Floating takes one element");
});

test("it hides when the app puts another element in place of its target", async () => {
  const [swapped, setSwapped] = createSignal(false);
  using page = shown(() => (
    <Tooltip.Floating label="Drop here" data-testid="tooltip">
      <Show when={swapped()} fallback={<button data-testid="one">One</button>}>
        <button data-testid="other">Other</button>
      </Show>
    </Tooltip.Floating>
  ));
  const state = stateOf(page.find);
  await userEvent.hover(page.get("one"));
  await state.opens();
  setSwapped(true);
  flush();
  await state.closes();
});

test("it renders its label once, however far the pointer moves", async () => {
  let made = 0;
  const Rich = () => {
    made += 1;
    return <i>Rich</i>;
  };
  using page = floatingPage({
    get label() {
      return <Rich />;
    },
  });
  for (const x of [20, 40, 60])
    await userEvent.hover(page.get("target"), { position: { x, y: 20 } });
  await page.opens();
  expect(made).toBe(1);
});

test("it shows where the pointer comes in, before the pointer moves", async () => {
  using page = floatingPage();
  page
    .get("target")
    .dispatchEvent(new MouseEvent("mouseenter", { clientX: target.left + 30, clientY: 160 }));
  await page.opens();
  await atRest();
  expect(boxOf(page.get("tooltip")).left).toBeCloseTo(target.left + 40, -0.01);
});

test("open at first, it stands at the start of the page until the pointer comes", async () => {
  using page = floatingPage({ defaultOpened: true });
  await page.opens();
  expect(page.get("tooltip").style.left).toBe("auto");
  await pointAt(page.get("target"), 50, 50);
  expect(page.get("tooltip").style.left).toMatch(/px$/);
});

test("a start position begins at the pointer, on the right of it in a right-to-left provider", async () => {
  for (const dir of ["ltr", "rtl"] as const) {
    using page = floatingPage({ position: "bottom-start" }, dir);
    const pointer = await pointAt(page.get("target"), 100, 60);
    await page.opens();
    const { left, right } = boxOf(page.get("tooltip"));
    expect((dir === "ltr" ? left : right) - pointer.x, dir).toBeCloseTo(0, -0.01);
    await pointerRestsAway();
  }
});

test("a label that changes while the pointer rests keeps the tooltip centred on it", async () => {
  using page = floatingPage({ position: "bottom" });
  const pointer = await pointAt(page.get("target"), 190, 60);
  await page.opens();
  page.setProps({ label: "A label with many more words" });
  const centre = () => centreOf(page.get("tooltip"));
  expect(centre() - pointer.x).toBeCloseTo(0, -0.01);
  page.setProps({ label: "many words ".repeat(20), multiline: true, w: 150 });
  expect(centre() - pointer.x).toBeCloseTo(0, -0.01);
});

test("it slides back from the sides of the page when it stands above or below the pointer", async () => {
  using page = floatingPage({ position: "bottom", label: "A long text that has no room there" });
  page.get("target").dispatchEvent(new MouseEvent("mouseenter", { clientX: 10, clientY: 150 }));
  await page.opens();
  expect(boxOf(page.get("tooltip")).left).toBe(5);
});

test("multiline is told on the tooltip, and autoContrast gives its text on a light colour one that is not white", async () => {
  using page = floatingPage({ multiline: true, color: "yellow", autoContrast: false });
  await pointAt(page.get("target"), 50, 50);
  await page.opens();
  expect(page.get("tooltip").hasAttribute("data-multiline")).toBe(true);
  const textColour = () => getComputedStyle(page.get("tooltip")).color;
  await expect.poll(textColour).toBe("rgb(255, 255, 255)");
  page.setProps({ multiline: false, autoContrast: true });
  await expect.poll(textColour).not.toBe("rgb(255, 255, 255)");
  expect(page.get("tooltip").hasAttribute("data-multiline")).toBe(false);
});

test("a label that changes by itself keeps the tooltip centred on the pointer", async () => {
  const [text, setText] = createSignal("Short");
  using page = floatingPage({
    position: "bottom",
    get label() {
      return text();
    },
  });
  const pointer = await pointAt(page.get("target"), 190, 60);
  await page.opens();
  setText("A longer label");
  flush();
  expect(centreOf(page.get("tooltip")) - pointer.x).toBeCloseTo(0, -0.01);
});
