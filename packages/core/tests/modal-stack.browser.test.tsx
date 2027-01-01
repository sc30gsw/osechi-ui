import { createComponent, type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading, merge, Show, type Signal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { page as browserPage, userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { portalHost } from "#/tests/portal-host.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

const ids = ["a", "b", "c"] as const;

function stackOnPage(given: Pick<Library.ModalProps, "closeOnClickOutside"> = {}) {
  const stack = library.createModalsStack(ids);
  const host = portalHost();
  const dispose = render(
    () =>
      createComponent(library.ModalStack, {
        get children() {
          return ids.map((id) =>
            createComponent(
              library.Modal,
              merge(stack.register(id), given, { label: id, children: `Body ${id}` }) as never,
            ),
          );
        },
      }),
    host,
  );
  return {
    stack,
    host,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

const dialogs = (host: HTMLElement) => [...host.querySelectorAll<HTMLElement>("[role=dialog]")];
const nameOf = (dialog: Element | null | undefined) =>
  dialog?.querySelector("h2")?.textContent ?? "";
const openIn = (host: HTMLElement) =>
  dialogs(host)
    .flatMap((dialog) => (dialog.matches(":popover-open") ? [nameOf(dialog)] : []))
    .toSorted();
const dialogNamed = (host: HTMLElement, name: string) => {
  const found = dialogs(host).find((dialog) => nameOf(dialog) === name);
  if (found === undefined) throw new Error(`no dialog named ${name}`);
  return found;
};
const overlays = (host: HTMLElement) =>
  [...host.querySelectorAll<HTMLElement>("[data-slot=dialog-backdrop]")].filter((overlay) =>
    overlay.matches(":popover-open"),
  );
const drawn = (host: HTMLElement) =>
  overlays(host).filter((overlay) => overlay.checkVisibility({ visibilityProperty: true }));

async function opened(page: ReturnType<typeof stackOnPage>, ...order: (typeof ids)[number][]) {
  for (const id of order) {
    page.stack.open(id);
    flush();
    await expect.poll(() => openIn(page.host)).toContain(id);
  }
}

test.each([
  [["a", "b"], ["a"], []],
  [["b", "a"], ["b"], []],
] as const)(
  "after %j opened, one Escape closes the last one and a second Escape the other",
  async (order, afterOne, afterTwo) => {
    using page = stackOnPage();
    await opened(page, ...order);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => openIn(page.host)).toEqual(afterOne);
    expect(page.stack.state).toEqual({ a: order[1] !== "a", b: order[1] !== "b", c: false });
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => openIn(page.host)).toEqual(afterTwo);
    expect(page.stack.state).toEqual({ a: false, b: false, c: false });
  },
);

test("toggle opens a closed Modal of the stack and closes an open one", async () => {
  using page = stackOnPage();
  page.stack.toggle("b");
  flush();
  await expect.poll(() => openIn(page.host)).toEqual(["b"]);
  page.stack.toggle("b");
  flush();
  await expect.poll(() => openIn(page.host)).toEqual([]);
});

test("a Modal that is opened again keeps its place, and one that closes under the top leaves the top where it is", async () => {
  using page = stackOnPage();
  await opened(page, "a", "b", "c");
  page.stack.open("a");
  flush();
  await atRest();
  expect(drawn(page.host).map(({ parentElement }) => nameOf(parentElement))).toEqual(["c"]);
  page.stack.close("b");
  flush();
  await expect.poll(() => openIn(page.host)).toEqual(["a", "c"]);
  expect(drawn(page.host)).toHaveLength(1);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => openIn(page.host)).toEqual(["a"]);
});

test("a Modal closed and opened again goes on top", async () => {
  using page = stackOnPage();
  await opened(page, "a", "b");
  page.stack.close("a");
  flush();
  await expect.poll(() => openIn(page.host)).toEqual(["b"]);
  page.stack.open("a");
  flush();
  await expect.poll(() => openIn(page.host)).toEqual(["a", "b"]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => openIn(page.host)).toEqual(["b"]);
  expect(page.stack.state).toEqual({ a: false, b: true, c: false });
});

test("closeAll closes every Modal of the stack", async () => {
  using page = stackOnPage();
  await opened(page, "a", "b", "c");
  page.stack.closeAll();
  flush();
  await expect.poll(() => openIn(page.host)).toEqual([]);
  expect(page.stack.state).toEqual({ a: false, b: false, c: false });
});

test("a press on the overlay of a Modal that stays open keeps focus in it, so it has focus again when the Modal over it closes", async () => {
  using page = stackOnPage({ closeOnClickOutside: false });
  await opened(page, "a");
  const under = dialogNamed(page.host, "a");
  await expect.poll(() => under.contains(document.activeElement)).toBe(true);
  await userEvent.click(overlays(page.host)[0], { position: { x: 3, y: 3 } });
  expect(under.contains(document.activeElement)).toBe(true);
  await opened(page, "b");
  await expect.poll(() => dialogNamed(page.host, "b").contains(document.activeElement)).toBe(true);
  page.stack.close("b");
  flush();
  await expect.poll(() => openIn(page.host)).toEqual(["a"]);
  expect(under.contains(document.activeElement)).toBe(true);
});

test.each([true, false])(
  "a stacked Modal written inside another, with withinPortal %s, takes a click on its button and a press on its overlay",
  async (withinPortal) => {
    const { Modal } = library;
    const stack = library.createModalsStack(ids);
    let saved = 0;
    const host = portalHost();
    const dispose = render(
      () => (
        <library.ModalStack>
          <Modal {...stack.register("a")} label="a" withinPortal={withinPortal}>
            <Modal {...stack.register("b")} label="b" withinPortal={withinPortal}>
              <button onClick={() => (saved += 1)}>Save</button>
            </Modal>
          </Modal>
        </library.ModalStack>
      ),
      host,
    );
    try {
      for (const id of ["a", "b"] as const) {
        stack.open(id);
        flush();
        await expect.element(browserPage.getByRole("dialog", { name: id })).toBeVisible();
      }
      await browserPage.getByRole("button", { name: "Save" }).click();
      expect(saved, "clicks on Save").toBe(1);
      await browserPage
        .elementLocator(document.documentElement)
        .click({ position: { x: 2, y: 2 }, force: true });
      await expect.poll(() => ({ ...stack.state })).toEqual({ a: true, b: false, c: false });
    } finally {
      dispose();
      host.remove();
    }
  },
);

test("a Modal that unmounts while open leaves the stack, so the Modal under it is uncovered again", async () => {
  const stack = library.createModalsStack(ids);
  const [shown, setShown] = createSignal(true);
  const host = portalHost();
  const { Modal } = library;
  const dispose = render(
    () => (
      <library.ModalStack>
        <Modal {...stack.register("a")} label="a">
          Body a
        </Modal>
        <Show when={shown()}>
          <Modal {...stack.register("b")} label="b">
            Body b
          </Modal>
        </Show>
      </library.ModalStack>
    ),
    host,
  );
  try {
    stack.open("a");
    flush();
    await expect.poll(() => openIn(host)).toEqual(["a"]);
    stack.open("b");
    flush();
    await expect.poll(() => drawn(host).length).toBe(1);
    expect(openIn(host)).toEqual(["a", "b"]);
    setShown(false);
    flush();
    await expect.poll(() => openIn(host)).toEqual(["a"]);
    expect(drawn(host)).toHaveLength(1);
  } finally {
    dispose();
    host.remove();
  }
});

type OpenModal = (label: string, given?: Partial<Library.ModalProps>) => JSX.Element;

function modalsOnPage(view: (modal: OpenModal) => JSX.Element) {
  const closes: string[] = [];
  const states = new Map<string, Signal<boolean>>();
  const stateOf = (label: string): Signal<boolean> => {
    const made = states.get(label) ?? createSignal(true);
    states.set(label, made);
    return made;
  };
  const modalOf: OpenModal = (label, given = {}) => (
    <library.Modal
      label={label}
      opened={stateOf(label)[0]()}
      onClose={() => {
        closes.push(label);
        stateOf(label)[1](false);
      }}
      {...given}
    >
      {given.children ?? <button>{`In ${label}`}</button>}
    </library.Modal>
  );
  const host = portalHost();
  const dispose = render(() => view(modalOf), host);
  const named = (label: string) => browserPage.getByRole("dialog", { name: label, exact: true });
  return {
    closes,
    named,
    shown: async (...labels: readonly string[]) => {
      for (const label of labels) await expect.element(named(label)).toBeVisible();
    },
    escape: async () => {
      closes.length = 0;
      await userEvent.keyboard("{Escape}");
      await atRest();
      return closes.toSorted();
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

test("one Escape closes the top Modal of each stack and each Modal outside a stack, and leaves the Modals under those", async () => {
  const { ModalStack } = library;
  using page = modalsOnPage((modal) => (
    <>
      <ModalStack>
        {modal("under", { stackId: "under" })}
        {modal("top", { stackId: "top" })}
      </ModalStack>
      <ModalStack>{modal("other", { stackId: "other" })}</ModalStack>
      {modal("alone")}
      {modal("last")}
    </>
  ));
  await page.shown("top", "other", "alone", "last");
  expect(await page.escape()).toEqual(["alone", "last", "other", "top"]);
  expect(await page.escape()).toEqual(["under"]);
});

test("one Escape leaves open the Modal with closeOnEscape false, on top or under another, and closes the rest", async () => {
  using page = modalsOnPage((modal) => (
    <>
      {modal("kept under", { closeOnEscape: false })}
      {modal("closes")}
      {modal("kept on top", { closeOnEscape: false })}
    </>
  ));
  await page.shown("kept under", "closes", "kept on top");
  expect(await page.escape()).toEqual(["closes"]);
});

test("one Escape closes a Modal and the Modal written inside it, and calls each onClose once", async () => {
  using page = modalsOnPage((modal) => modal("outer", { children: modal("inner") }));
  await page.shown("outer", "inner");
  expect(await page.escape()).toEqual(["inner", "outer"]);
});

test("one Escape leaves open a Modal with trapFocus false that does not hold focus", async () => {
  using page = modalsOnPage((modal) => (
    <>
      {modal("beside", { trapFocus: false, withOverlay: false })}
      {modal("on top")}
    </>
  ));
  await page.shown("beside", "on top");
  await expect
    .poll(() => document.activeElement?.closest("[role=dialog]"))
    .toBe(page.named("on top").element());
  expect(await page.escape()).toEqual(["on top"]);
});

test("an Escape that a handler prevented, or pressed on an element that keeps it, closes none of the open Modals", async () => {
  using page = modalsOnPage((modal) => (
    <>
      {modal("first")}
      {modal("second", {
        children: (
          <>
            <input aria-label="Prevents" onKeyDown={(event) => event.preventDefault()} />
            <input aria-label="Keeps" data-osechi-stop-propagation="true" />
          </>
        ),
      })}
    </>
  ));
  await page.shown("first", "second");
  for (const name of ["Prevents", "Keeps"]) {
    (browserPage.getByRole("textbox", { name }).element() as HTMLElement).focus();
    expect(await page.escape(), name).toEqual([]);
  }
});

test("an Escape from a composition, or one that a handler stopped or prevented, closes nothing, and any other reaches the page's own listeners", async () => {
  using page = stackOnPage();
  await opened(page, "a", "b");
  const press = (init: KeyboardEventInit = {}, target: EventTarget = document.body) => {
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(event);
    return event;
  };
  press({ isComposing: true });
  const stopper = (event: Event) => event.stopPropagation();
  const preventer = (event: Event) => event.preventDefault();
  const field = document.createElement("input");
  dialogs(page.host)[1].append(field);
  field.addEventListener("keydown", stopper);
  press({}, field);
  field.removeEventListener("keydown", stopper);
  field.addEventListener("keydown", preventer);
  press({}, field);
  field.removeEventListener("keydown", preventer);
  await atRest();
  expect(page.stack.state).toEqual({ a: true, b: true, c: false });
  let heard = 0;
  document.body.addEventListener("keydown", () => (heard += 1), { once: true });
  press();
  await expect.poll(() => page.stack.state.b).toBe(false);
  expect(heard).toBe(1);
  expect(page.stack.state.a).toBe(true);
});

test("a Modal with a stackId outside a Modal.Stack, or without one inside it, draws its overlay as it does alone", async () => {
  const host = portalHost();
  const dispose = render(
    () => [
      createComponent(library.Modal, {
        label: "Loose",
        opened: true,
        stackId: "loose",
        onClose() {},
        children: "Body",
      }),
      createComponent(library.ModalStack, {
        get children() {
          return createComponent(library.Modal, {
            label: "Unnamed",
            opened: true,
            onClose() {},
            children: "Body",
          });
        },
      }),
    ],
    host,
  );
  await expect.poll(() => openIn(host).length).toBe(2);
  expect(drawn(host)).toHaveLength(2);
  dispose();
  host.remove();
});

function twoModalsThatLoad(isStacked = true) {
  const stack = library.createModalsStack(["under", "top"]);
  const load = Promise.withResolvers<string>();
  const [user, setUser] = createSignal("Aki");
  const asked: string[] = [];
  const host = portalHost();
  const modal = (id: "under" | "top") =>
    merge(stack.register(id), {
      label: id,
      onClose: () => {
        asked.push(id);
        stack.close(id);
      },
    });
  const dispose = render(() => {
    const name = createMemo(() => (user() === "Aki" ? Promise.resolve("Aki") : load.promise));
    const modals = () => (
      <>
        <library.Modal {...modal("under")} />
        <library.Modal {...modal("top")}>
          <Loading fallback="Loading">
            <output>{name()}</output>
          </Loading>
        </library.Modal>
      </>
    );
    return (
      <>
        <p>{name()}</p>
        {isStacked ? <library.Modal.Stack>{modals()}</library.Modal.Stack> : modals()}
      </>
    );
  }, host);
  return {
    stack,
    host,
    asked,
    startLoad: () => setUser("Bea"),
    endLoad: () => load.resolve("Bea"),
    pageText: () => host.querySelector("p")?.textContent,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

test("the top Modal closed in the tick of a load that the page waits for hands Escape and the overlay to the Modal under it", async () => {
  using page = twoModalsThatLoad();
  await expect.poll(page.pageText).toBe("Aki");
  page.stack.open("under");
  flush();
  page.stack.open("top");
  await expect.poll(() => openIn(page.host).length).toBe(2);
  page.startLoad();
  page.stack.close("top");
  await expect.poll(() => openIn(page.host)).toEqual(["under"]);
  expect(drawn(page.host)).toHaveLength(1);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => openIn(page.host)).toEqual([]);
  page.endLoad();
  await expect.poll(page.pageText).toBe("Bea");
  expect(page.stack.state).toEqual({ under: false, top: false });
});

test("a Modal opened over another in the tick of a load that the page waits for covers it only once the load ends", async () => {
  using page = twoModalsThatLoad();
  await expect.poll(page.pageText).toBe("Aki");
  page.stack.open("under");
  await expect.poll(() => drawn(page.host).length).toBe(1);
  page.startLoad();
  page.stack.open("top");
  for (let frame = 0; frame < 10; frame += 1) {
    await new Promise(requestAnimationFrame);
    expect(openIn(page.host)).toEqual(["under"]);
    expect(drawn(page.host)).toHaveLength(1);
  }
  page.endLoad();
  await expect.poll(() => openIn(page.host)).toEqual(["top", "under"]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => openIn(page.host)).toEqual(["under"]);
});

for (const change of ["opened", "closed"] as const) {
  test(`Escape asks only the open Modal, beside one outside a stack that was ${change} in the tick of a load that the page waits for`, async () => {
    using page = twoModalsThatLoad(false);
    await expect.poll(page.pageText).toBe("Aki");
    page.stack.open("under");
    flush();
    if (change === "closed") {
      page.stack.open("top");
      await expect.poll(() => openIn(page.host).length).toBe(2);
    }
    page.startLoad();
    if (change === "opened") page.stack.open("top");
    else page.stack.close("top");
    await expect.poll(() => openIn(page.host)).toEqual(["under"]);
    await atRest();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.asked.length).toBeGreaterThan(0);
    expect(page.asked).toEqual(["under"]);
    page.endLoad();
    await expect.poll(page.pageText).toBe("Bea");
  });
}
