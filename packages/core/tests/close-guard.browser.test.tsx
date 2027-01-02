import { createComponent, type JSX, render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { pullOn } from "#/spec/drawer-actions.ts";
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

const layers = [
  { name: "Modal", create: library.createModalCloseGuard },
  { name: "Drawer", create: library.createDrawerCloseGuard },
] as const;

type Layer = (typeof layers)[number];

function layerOnPage(layer: Layer, children: () => JSX.Element) {
  const [opened, setOpened] = createSignal(true);
  const onClose = vi.fn();
  const host = portalHost();
  const dispose = render(
    () =>
      createComponent(library[layer.name], {
        get opened() {
          return opened();
        },
        onClose,
        label: "Editor",
        size: 200,
        transitionProps: { duration: 0 },
        get children() {
          return children();
        },
      } as never),
    host,
  );
  flush();
  return {
    onClose,
    open: (value: boolean) => {
      setOpened(value);
      flush();
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

const settled = () => new Promise((done) => setTimeout(done));
const named = (name: string) =>
  [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (button) => button.textContent === name || button.ariaLabel === name,
  );
const press = (name: string) => {
  const button = named(name);
  if (button === undefined) throw new Error(`no button named ${name}`);
  button.click();
};

function guarded(layer: Layer, guard?: Library.ModalCloseGuard, name = "Done") {
  return () => {
    const close = layer.create(guard);
    return createComponent(library.Button, { onClick: () => close(), children: name });
  };
}

test.each(layers)(
  "$name: a guard that says no is asked by the close button, Escape, a press outside and the returned function, and keeps it open",
  async (layer) => {
    const guard = vi.fn(() => false);
    using page = layerOnPage(layer, guarded(layer, guard));
    press("Close");
    expect(guard).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{Escape}");
    expect(guard).toHaveBeenCalledTimes(2);
    const at = layer.name === "Modal" ? { x: 3, y: 3 } : { x: innerWidth - 40, y: 3 };
    await userEvent.click(document.body, { position: at, force: true });
    expect(guard).toHaveBeenCalledTimes(3);
    press("Done");
    expect(guard).toHaveBeenCalledTimes(4);
    await settled();
    expect(page.onClose).not.toHaveBeenCalled();
  },
);

test.each(layers)(
  "$name: with no guard, and with one that says yes, each way asks once",
  async (layer) => {
    for (const guard of [undefined, () => true, () => Promise.resolve(true)]) {
      using page = layerOnPage(layer, guarded(layer, guard));
      press("Done");
      await expect.poll(() => page.onClose.mock.calls.length).toBe(1);
      press("Close");
      await expect.poll(() => page.onClose.mock.calls.length).toBe(2);
    }
  },
);

test("while a promise is open no other guard is asked, and its answer decides", async () => {
  const [modal] = layers;
  for (const { answer, closes } of [
    { answer: true, closes: 1 },
    { answer: false, closes: 0 },
  ]) {
    const { promise, resolve } = Promise.withResolvers<boolean>();
    const guard = vi.fn(() => promise);
    using page = layerOnPage(modal, guarded(modal, guard));
    press("Close");
    await userEvent.keyboard("{Escape}");
    press("Done");
    expect(guard).toHaveBeenCalledTimes(1);
    expect(page.onClose).not.toHaveBeenCalled();
    resolve(answer);
    await settled();
    expect(page.onClose).toHaveBeenCalledTimes(closes);
    press("Close");
    expect(guard).toHaveBeenCalledTimes(2);
  }
});

test("a promise that is refused keeps the Modal open and lets it be asked again", async () => {
  const [modal] = layers;
  const guard = vi.fn(() => Promise.reject(new Error("offline")));
  using page = layerOnPage(modal, guarded(modal, guard));
  press("Close");
  await settled();
  press("Close");
  await settled();
  expect(guard).toHaveBeenCalledTimes(2);
  expect(page.onClose).not.toHaveBeenCalled();
});

test("an answer that lands after the app closed the Modal does nothing", async () => {
  const [modal] = layers;
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const guard = vi.fn(() => promise);
  using page = layerOnPage(modal, guarded(modal, guard));
  press("Close");
  page.open(false);
  page.open(true);
  resolve(true);
  await settled();
  expect(page.onClose).not.toHaveBeenCalled();
  await expect.poll(() => named("Close")).toBeDefined();
  press("Close");
  expect(guard).toHaveBeenCalledTimes(2);
});

test("guards are asked in order up to the first that says no, and one that left is not asked", () => {
  const [modal] = layers;
  const [there, setThere] = createSignal(true);
  let firstAllows = false;
  const first = vi.fn(() => firstAllows);
  const second = vi.fn(() => false);
  using page = layerOnPage(modal, () => [
    createComponent(guarded(modal, first, "First"), {}),
    createComponent(Show, {
      get when() {
        return there();
      },
      children: () => createComponent(guarded(modal, second, "Second"), {}),
    }),
  ]);
  press("Close");
  expect(first).toHaveBeenCalledTimes(1);
  expect(second).not.toHaveBeenCalled();
  firstAllows = true;
  press("Close");
  expect(second).toHaveBeenCalledTimes(1);
  expect(page.onClose).not.toHaveBeenCalled();
  setThere(false);
  flush();
  press("Close");
  expect(second).toHaveBeenCalledTimes(1);
  expect(page.onClose).toHaveBeenCalledTimes(1);
});

test("a guard that comes to the page while another is asked is asked too", async () => {
  const [modal] = layers;
  const [there, setThere] = createSignal(false);
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const second = vi.fn(() => false);
  using page = layerOnPage(modal, () => [
    createComponent(
      guarded(modal, () => promise, "First"),
      {},
    ),
    createComponent(Show, {
      get when() {
        return there();
      },
      children: () => createComponent(guarded(modal, second, "Second"), {}),
    }),
  ]);
  press("Close");
  setThere(true);
  flush();
  resolve(true);
  await settled();
  expect(second).toHaveBeenCalledTimes(1);
  expect(page.onClose).not.toHaveBeenCalled();
});

test("a guard that leaves the page while another is asked is not asked", async () => {
  const [modal] = layers;
  const [there, setThere] = createSignal(true);
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const second = vi.fn(() => false);
  using page = layerOnPage(modal, () => [
    createComponent(
      guarded(modal, () => promise, "First"),
      {},
    ),
    createComponent(Show, {
      get when() {
        return there();
      },
      children: () => createComponent(guarded(modal, second, "Second"), {}),
    }),
  ]);
  press("Close");
  setThere(false);
  flush();
  resolve(true);
  await settled();
  expect(second).not.toHaveBeenCalled();
  expect(page.onClose).toHaveBeenCalledTimes(1);
});

test("a guard whose own work takes it off the page still closes the Modal when it allows it", async () => {
  const [modal] = layers;
  const [dirty, setDirty] = createSignal(true);
  const saves = async () => {
    await settled();
    setDirty(false);
    return true;
  };
  using page = layerOnPage(modal, () =>
    createComponent(Show, {
      get when() {
        return dirty();
      },
      children: () => createComponent(guarded(modal, saves), {}),
    }),
  );
  press("Close");
  await expect.poll(() => page.onClose.mock.calls.length).toBe(1);
  expect(named("Done"), "the guard's own button").toBeUndefined();
});

test("a guard that throws keeps the Modal open and lets it be asked again", () => {
  const [modal] = layers;
  const guard = vi.fn(() => {
    throw new Error("broken");
  });
  let requestClose = () => {};
  using page = layerOnPage(modal, () => {
    requestClose = modal.create(guard);
    return "Body";
  });
  expect(requestClose).toThrow("broken");
  expect(requestClose).toThrow("broken");
  expect(guard).toHaveBeenCalledTimes(2);
  expect(page.onClose).not.toHaveBeenCalled();
});

test("each function guards the nearest layer of its own kind", () => {
  const [modal, drawer] = layers;
  for (const { outer, inner } of [
    { outer: modal, inner: drawer },
    { outer: drawer, inner: modal },
  ]) {
    const guard = vi.fn(() => false);
    const innerCloses = vi.fn();
    using page = layerOnPage(outer, () =>
      createComponent(library[inner.name], {
        opened: true,
        onClose: innerCloses,
        label: "Inner",
        withCloseButton: false,
        transitionProps: { duration: 0 },
        get children() {
          return createComponent(guarded(outer, guard), {});
        },
      } as never),
    );
    press("Done");
    expect(guard, outer.name).toHaveBeenCalledTimes(1);
    press("Close");
    expect(guard, outer.name).toHaveBeenCalledTimes(2);
    expect(page.onClose, outer.name).not.toHaveBeenCalled();
    expect(innerCloses, inner.name).not.toHaveBeenCalled();
  }
});

test("a pull that a guard refuses, or that throws, leaves the Drawer at its place", async () => {
  const [, drawer] = layers;
  const broken = new Error("broken");
  const thrown: unknown[] = [];
  const heard = (event: ErrorEvent) => {
    thrown.push(event.error);
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  window.addEventListener("error", heard, { capture: true });
  onTestFinished(() => window.removeEventListener("error", heard, { capture: true }));
  for (const guard of [
    () => false,
    () => {
      throw broken;
    },
  ]) {
    const asked = vi.fn(guard);
    using page = layerOnPage(drawer, guarded(drawer, asked));
    const content = document.querySelector<HTMLElement>("[role=dialog]");
    if (content === null) throw new Error("the page has no Drawer.");
    const pull = pullOn(content);
    pull.to(-20, 0);
    pull.to(-180, 0);
    pull.letGo();
    const clicked = vi.fn();
    content.addEventListener("click", clicked);
    content.click();
    expect(clicked, "the click that the pull leaves behind").not.toHaveBeenCalled();
    await settled();
    expect(asked).toHaveBeenCalledTimes(1);
    expect(page.onClose).not.toHaveBeenCalled();
    expect(content.hasAttribute("data-dragging")).toBe(false);
    await expect.poll(() => Math.round(content.getBoundingClientRect().left)).toBe(0);
  }
  expect(thrown).toEqual([broken]);
});

test("a click that onClose makes as a pull closes the Drawer is heard", async () => {
  const [, drawer] = layers;
  using page = layerOnPage(
    drawer,
    guarded(drawer, () => true),
  );
  const beside = document.body.appendChild(document.createElement("button"));
  onTestFinished(() => beside.remove());
  const clicked = vi.fn();
  beside.addEventListener("click", clicked);
  page.onClose.mockImplementation(() => beside.click());
  const content = document.querySelector<HTMLElement>("[role=dialog]");
  if (content === null) throw new Error("the page has no Drawer.");
  const pull = pullOn(content);
  pull.to(-20, 0);
  pull.to(-180, 0);
  pull.letGo();
  expect(page.onClose).toHaveBeenCalledTimes(1);
  expect(clicked).toHaveBeenCalledTimes(1);
  await settled();
});

test("a guard that asks to close from inside itself is asked once", () => {
  const [modal] = layers;
  const asked = vi.fn();
  using page = layerOnPage(modal, () => {
    const close = modal.create(() => {
      asked();
      close();
      return true;
    });
    return "Body";
  });
  press("Close");
  expect(asked).toHaveBeenCalledTimes(1);
  expect(page.onClose).toHaveBeenCalledTimes(1);
});

test("one Escape opens the question of a guard and the next one closes only the question", async () => {
  const [modal] = layers;
  using page = layerOnPage(modal, () => {
    const [asks, setAsks] = createSignal(false);
    let answered: ((allows: boolean) => void) | undefined;
    modal.create(
      () =>
        new Promise<boolean>((resolve) => {
          answered = resolve;
          setAsks(true);
        }),
    );
    return createComponent(library.Modal, {
      label: "Discard changes?",
      transitionProps: { duration: 0 },
      get opened() {
        return asks();
      },
      onClose: () => {
        answered?.(false);
        setAsks(false);
      },
    } as never);
  });
  const question = () =>
    [...document.querySelectorAll("[role=dialog]:popover-open")].some((dialog) =>
      dialog.textContent.includes("Discard changes?"),
    );
  await userEvent.keyboard("{Escape}");
  await expect.poll(question).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(question).toBe(false);
  await settled();
  expect(page.onClose).not.toHaveBeenCalled();
});

test("outside a Modal and a Drawer the returned function does nothing", () => {
  for (const layer of layers) {
    const guard = vi.fn(() => true);
    const host = portalHost();
    const dispose = render(() => createComponent(guarded(layer, guard), {}), host);
    flush();
    press("Done");
    expect(guard).not.toHaveBeenCalled();
    dispose();
    host.remove();
  }
});
