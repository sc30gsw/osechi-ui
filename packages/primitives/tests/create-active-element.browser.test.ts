import { createSignal } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createActiveElement } from "#/src/index.ts";
import {
  flush,
  mount,
  record,
  reportAfterDispose,
  unmount,
  watch,
} from "#/tests/support/browser-harness.ts";
import {
  attached,
  box,
  button,
  engineWait,
  nextTask,
  tab,
  witnessed,
} from "#/tests/support/dom.ts";
import { replaced, withoutGlobal } from "#/tests/support/replace.ts";
import { withNoFocusout } from "#/spec/focus-page.ts";

function shadowHost(): { host: HTMLDivElement; inner: HTMLButtonElement } {
  const host = box("host");
  const root = host.attachShadow({ mode: "open" });
  const inner = document.createElement("button");
  inner.textContent = "inner";
  root.append(inner);
  return { host, inner };
}

test("it reads the focused element at once, the body when nothing has focus, and follows focus as it moves", async () => {
  const first = button("first");
  const second = button("second");
  const active = mount(() => createActiveElement());
  expect(active()).toBe(document.body);

  first.focus();
  await expect.poll(active, engineWait).toBe(first);
  second.focus();
  await expect.poll(active, engineWait).toBe(second);
  second.blur();
  await expect.poll(active, engineWait).toBe(document.body);
});

test("one Tab reports the element that took focus, and not the body between the two", async () => {
  const first = button("first");
  const second = button("second");
  first.focus();
  const { seen } = mount(() => ({ seen: watch(createActiveElement()) }));
  const arrived = record(second, "focusin");

  await tab();
  await witnessed(arrived, (events) => events.length > 0, "focus arriving on the second element");
  await nextTask();
  flush();
  expect(seen).toEqual([first, second]);
});

test("a blur with no element taking focus reads it again, even when the focusout is stopped", async () => {
  const first = button("first");
  first.addEventListener("focusout", (event) => event.stopPropagation());
  const active = mount(() => createActiveElement());
  first.focus();
  await expect.poll(active, engineWait).toBe(first);

  first.blur();
  await expect.poll(active, engineWait).toBe(document.body);
});

test("deep follows focus into an open shadow root, and without it the host is the focused element", async () => {
  const { host, inner } = shadowHost();
  const deep = mount(() => createActiveElement());
  const shallow = mount(() => createActiveElement({ deep: false }));

  inner.focus();
  await expect.poll(deep, engineWait).toBe(inner);
  expect(shallow()).toBe(host);
});

function shadowButtons(parent?: ParentNode): {
  root: ShadowRoot;
  one: HTMLButtonElement;
  two: HTMLButtonElement;
} {
  const root = box("host", parent).attachShadow({ mode: "open" });
  return { root, one: button("one", root), two: button("two", root) };
}

test("deep follows a move between two elements of one shadow root, whose focusin the document does not hear", async () => {
  const { one, two } = shadowButtons();
  const active = mount(() => createActiveElement());
  const heardByTheDocument = record(document, "focusin", true);

  one.focus();
  await expect.poll(active, engineWait).toBe(one);
  heardByTheDocument.length = 0;
  two.focus();
  await expect.poll(active, engineWait).toBe(two);
  expect(heardByTheDocument).toEqual([]);
});

test("one Tab inside a shadow root reports the element that took focus, and not the host or the body between the two", async () => {
  const { one, two } = shadowButtons();
  one.focus();
  const { seen } = mount(() => ({ seen: watch(createActiveElement()) }));
  const arrived = record(two, "focusin");

  await tab();
  await witnessed(arrived, (events) => events.length > 0, "focus arriving on the second element");
  await nextTask();
  flush();
  expect(seen).toEqual([one, two]);
});

test("deep follows a move from an element in a shadow root to that root's own host, when the host takes focus itself", async () => {
  const { host, inner } = shadowHost();
  host.tabIndex = 0;
  const active = mount(() => createActiveElement());
  inner.focus();
  await expect.poll(active, engineWait).toBe(inner);

  host.focus();
  await expect.poll(active, engineWait).toBe(host);
});

test.each([
  { place: "in the page", parent: (): ParentNode => document.body },
  { place: "in that shadow root", parent: (root: ShadowRoot): ParentNode => root },
])(
  "one Tab inside a shadow root, while a blur handler removes a node $place, ends on the element that took focus, and a later move in that root is followed",
  async ({ parent }) => {
    const { root, one, two } = shadowButtons();
    const tooltip = box("tooltip", parent(root));
    one.addEventListener("blur", () => tooltip.remove());
    one.focus();
    const active = mount(() => createActiveElement());
    const arrived = record(two, "focusin");

    await tab();
    await witnessed(arrived, (events) => events.length > 0, "focus arriving on the second element");
    await expect.poll(active, engineWait).toBe(two);
    one.focus();
    await expect.poll(active, engineWait).toBe(one);
  },
);

test("deep follows a move inside a shadow root nested in another, and a move out of it into the outer one", async () => {
  const outer = shadowButtons();
  const inner = shadowButtons(outer.root);
  const active = mount(() => createActiveElement());

  inner.one.focus();
  await expect.poll(active, engineWait).toBe(inner.one);
  inner.two.focus();
  await expect.poll(active, engineWait).toBe(inner.two);
  outer.one.focus();
  await expect.poll(active, engineWait).toBe(outer.one);
});

test("once the owner is disposed, a move inside a shadow root it was following is no longer followed", async () => {
  const { one, two } = shadowButtons();
  const active = mount(() => createActiveElement());
  one.focus();
  await expect.poll(active, engineWait).toBe(one);
  const focused = record(two, "focusin");

  unmount();
  two.focus();
  await witnessed(focused, (seen) => seen.length > 0, "the focusin");
  expect(active()).toBe(one);
});

test("a change of deep reads the element again", async () => {
  const { host, inner } = shadowHost();
  const [deep, setDeep] = createSignal(true);
  const active = mount(() => createActiveElement({ deep }));

  inner.focus();
  await expect.poll(active, engineWait).toBe(inner);
  setDeep(false);
  flush();
  expect(active()).toBe(host);
});

test("a widget that stops focusin and focusout from propagating hides nothing from it", async () => {
  const widget = box("widget");
  const inner = button("inner", widget);
  for (const type of ["focusin", "focusout"]) {
    widget.addEventListener(type, (event) => event.stopPropagation());
  }
  const active = mount(() => createActiveElement());

  inner.focus();
  await expect.poll(active, engineWait).toBe(inner);
});

test("where the document leaves activeElement out, it reads null", () => {
  const restore = replaced(document, "activeElement", undefined);
  try {
    const active = mount(() => createActiveElement());

    expect(active()).toBe(null);
  } finally {
    restore();
  }
});

test("a focused element that is removed is not kept, in the page or in a shadow root on the way to it", async () => {
  const first = button("first");
  const { inner } = shadowHost();
  const active = mount(() => createActiveElement());

  first.focus();
  await expect.poll(active, engineWait).toBe(first);
  first.remove();
  await expect.poll(active, engineWait).toBe(document.body);
  inner.focus();
  await expect.poll(active, engineWait).toBe(inner);
  inner.remove();
  await expect.poll(active, engineWait).toBe(document.body);
});

function silencingFocusout<T>(run: () => T): T {
  const silence = (event: Event) => event.stopImmediatePropagation();
  window.addEventListener("focusout", silence, true);
  try {
    return run();
  } finally {
    window.removeEventListener("focusout", silence, true);
  }
}

test("once document.body is replaced, a focused element removed from the new body is not kept, in an engine that sends no focusout for the removal", async () => {
  const active = mount(() => createActiveElement());
  const original = document.body;
  const fresh = document.createElement("body");
  original.replaceWith(fresh);
  try {
    const first = button("first");
    first.focus();
    await expect.poll(active, engineWait).toBe(first);

    silencingFocusout(() => first.remove());
    await expect.poll(active, engineWait).toBe(fresh);
  } finally {
    fresh.replaceWith(original);
  }
});

test("without MutationObserver it still follows focus, and nothing throws", async () => {
  const first = button("first");
  const active = withoutGlobal("MutationObserver", () => mount(() => createActiveElement()));

  first.focus();
  await expect.poll(active, engineWait).toBe(first);
});

function frameWithField(): { frame: HTMLIFrameElement; focusField: () => void } {
  const frame = attached(document.createElement("iframe"));
  const page = frame.contentDocument;
  if (!page) throw new Error("the frame has no document");
  const field = page.createElement("input");
  page.body.append(field);
  return { frame, focusField: () => field.focus() };
}

test("focus that moves into a frame and back to nothing in the page is followed, though the page then hears only its window take focus", async () => {
  const { frame, focusField } = frameWithField();
  const active = mount(() => createActiveElement());
  focusField();
  await expect.poll(active, engineWait).toBe(frame);
  const heard = record(document, "focusin", true);

  await userEvent.click(box("a place in the page that takes no focus"));
  await expect.poll(() => document.activeElement, engineWait).toBe(document.body);
  await expect.poll(active, engineWait).toBe(document.body);
  expect(heard).toEqual([]);
});

test("focus that moves into a frame is followed in an engine that tells the window before the page names the frame", async () => {
  const { frame, focusField } = frameWithField();
  const active = mount(() => createActiveElement());
  Object.defineProperty(document, "activeElement", { configurable: true, value: document.body });
  onTestFinished(() => void Reflect.deleteProperty(document, "activeElement"));

  focusField();
  flush();
  expect(active()).toBe(document.body);
  Reflect.deleteProperty(document, "activeElement");
  await expect.poll(active, engineWait).toBe(frame);
  await userEvent.click(box("a place in the page that takes no focus"));
});

test("an option that changes between the window's blur and the next task does not drop the read left for that task", async () => {
  const { frame, focusField } = frameWithField();
  const [deep, setDeep] = createSignal(true);
  const active = mount(() => createActiveElement({ deep }));
  Object.defineProperty(document, "activeElement", { configurable: true, value: document.body });
  onTestFinished(() => void Reflect.deleteProperty(document, "activeElement"));

  focusField();
  setDeep(false);
  flush();
  expect(active()).toBe(document.body);
  Reflect.deleteProperty(document, "activeElement");
  await expect.poll(active, engineWait).toBe(frame);
  await userEvent.click(box("a place in the page that takes no focus"));
});

test("an option that changes with no read left for the next task adds none, so a removal it leaves out stays unseen", async () => {
  const focused = button("focused");
  const [triggerOnRemoval, setTriggerOnRemoval] = createSignal(true);
  const active = mount(() => createActiveElement({ triggerOnRemoval }));
  focused.focus();
  await expect.poll(active, engineWait).toBe(focused);
  await nextTask();

  setTriggerOnRemoval(false);
  flush();
  withNoFocusout(() => focused.remove());
  await nextTask();
  flush();
  expect(active()).toBe(focused);
});

test("focus that moves from a frame to an element of the page is one change", async () => {
  const { frame, focusField } = frameWithField();
  const first = button("first");
  const { active, seen } = mount(() => {
    const value = createActiveElement();
    return { active: value, seen: watch(value) };
  });
  focusField();
  await expect.poll(active, engineWait).toBe(frame);

  await userEvent.click(first);
  await expect.poll(active, engineWait).toBe(first);
  await nextTask();
  flush();
  expect(seen).toEqual([document.body, frame, first]);
});

test("once the owner is disposed, focus is no longer followed", async () => {
  const first = button("first");
  const active = mount(() => createActiveElement());

  const focused = record(first, "focusin");

  unmount();
  first.focus();
  await witnessed(focused, (seen) => seen.length > 0, "the focusin");
  expect(active()).toBe(document.body);
});

test("once the owner is disposed, the read that two moves in one task left for the next task is dropped", () => {
  const first = button("first");
  const second = button("second");
  const third = button("third");
  first.focus();
  mount(() => createActiveElement());

  second.focus();
  third.focus();
  expect(reportAfterDispose()).toEqual([]);
});

const readBeforeTheNextTask: readonly [string, (focused: HTMLElement) => void][] = [
  ["a blur to nothing", (focused) => focused.blur()],
  [
    "focus that the window's own blur finds changed",
    (focused) => {
      silencingFocusout(() => focused.blur());
      window.dispatchEvent(new Event("blur"));
    },
  ],
];

for (const [what, leaves] of readBeforeTheNextTask) {
  test(`${what} is read before the next task`, async () => {
    const first = button("first");
    const active = mount(() => createActiveElement());
    first.focus();
    await expect.poll(active, engineWait).toBe(first);
    await nextTask();

    const taskQueuedBefore = nextTask();
    leaves(first);
    await taskQueuedBefore;
    flush();
    expect(active()).toBe(document.body);
  });
}

test("a focused element that is removed as another is added is not kept, in an engine that sends no focusout for the removal", async () => {
  const first = button("first");
  const active = mount(() => createActiveElement());
  first.focus();
  await expect.poll(active, engineWait).toBe(first);
  await nextTask();

  silencingFocusout(() => first.remove());
  button("second");
  await expect.poll(active, engineWait).toBe(document.body);
});
