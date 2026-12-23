import { createComponent, type JSX, render } from "@solidjs/web";
import { createSignal, flush, merge, Show, type Signal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { page as browserPage, userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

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
  const host = document.createElement("div");
  document.body.append(host);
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
const openIn = (host: HTMLElement) =>
  dialogs(host).flatMap((dialog) =>
    dialog.matches(":popover-open") ? [dialog.querySelector("h2")?.textContent] : [],
  );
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

test("only the Modal opened last draws its overlay, and the one under it draws it again once it is on top", async () => {
  using page = stackOnPage();
  await opened(page, "a", "b", "c");
  expect(overlays(page.host)).toHaveLength(3);
  expect(drawn(page.host)).toHaveLength(1);
  expect(drawn(page.host)[0]).toBe(overlays(page.host)[2]);
  page.stack.close("c");
  flush();
  await expect.poll(() => drawn(page.host).length).toBe(1);
  expect(drawn(page.host)[0]).toBe(overlays(page.host)[1]);
  page.stack.close("b");
  flush();
  await expect.poll(() => openIn(page.host)).toEqual(["a"]);
  expect(drawn(page.host)).toHaveLength(1);
});

test("a Modal that is opened again keeps its place, and one that closes under the top leaves the top where it is", async () => {
  using page = stackOnPage();
  await opened(page, "a", "b", "c");
  page.stack.open("a");
  flush();
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(drawn(page.host)[0]).toBe(overlays(page.host)[2]);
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

test("a press outside the top Modal asks the app to close that one and no other", async () => {
  using page = stackOnPage();
  await opened(page, "a", "b");
  const top = overlays(page.host)[1];
  top.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
  top.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, composed: true }));
  await new Promise((resolve) => setTimeout(resolve, 150));
  await expect.poll(() => page.stack.state.b).toBe(false);
  expect(page.stack.state.a).toBe(true);
});

test("a press on the overlay of a Modal that stays open keeps focus in it, so it has focus again when the Modal over it closes", async () => {
  using page = stackOnPage({ closeOnClickOutside: false });
  await opened(page, "a");
  const [under] = dialogs(page.host);
  await expect.poll(() => under.contains(document.activeElement)).toBe(true);
  await userEvent.click(overlays(page.host)[0], { position: { x: 3, y: 3 } });
  expect(under.contains(document.activeElement)).toBe(true);
  await opened(page, "b");
  await expect.poll(() => dialogs(page.host)[1].contains(document.activeElement)).toBe(true);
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
    const host = document.createElement("div");
    document.body.append(host);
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
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () =>
      createComponent(library.ModalStack, {
        get children() {
          return [
            createComponent(
              library.Modal,
              merge(stack.register("a"), { label: "a", children: "Body a" }) as never,
            ),
            createComponent(Show, {
              get when() {
                return shown();
              },
              children: () =>
                createComponent(
                  library.Modal,
                  merge(stack.register("b"), { label: "b", children: "Body b" }) as never,
                ),
            }),
          ];
        },
      }),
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
  const host = document.createElement("div");
  document.body.append(host);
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
      await new Promise((resolve) => setTimeout(resolve, 150));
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
  await new Promise((resolve) => setTimeout(resolve, 150));
  expect(page.stack.state).toEqual({ a: true, b: true, c: false });
  let heard = 0;
  document.body.addEventListener("keydown", () => (heard += 1), { once: true });
  press();
  await expect.poll(() => page.stack.state.b).toBe(false);
  expect(heard).toBe(1);
  expect(page.stack.state.a).toBe(true);
});

test("createModalsStack tells the state of each Modal, and register gives the props that tie a Modal to it", () => {
  const stack = library.createModalsStack(["a", "b"]);
  expect(stack.state).toEqual({ a: false, b: false });
  stack.open("a");
  flush();
  expect(stack.state).toEqual({ a: true, b: false });
  expect(Object.keys(stack.state)).toEqual(["a", "b"]);
  const registered = stack.register("a");
  expect(registered.opened).toBe(true);
  expect(registered.stackId).toBe("a");
  registered.onClose();
  flush();
  expect(stack.register("a").opened).toBe(false);
  stack.toggle("b");
  flush();
  expect(stack.state.b).toBe(true);
  stack.toggle("b");
  flush();
  expect(stack.state.b).toBe(false);
  stack.open("a");
  stack.open("b");
  stack.closeAll();
  flush();
  expect(stack.state).toEqual({ a: false, b: false });
});

test("a Modal with a stackId outside a Modal.Stack, or without one inside it, draws its overlay as it does alone", async () => {
  const host = document.createElement("div");
  document.body.append(host);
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
