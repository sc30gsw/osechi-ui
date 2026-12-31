import { render } from "@solidjs/web";
import * as fc from "fast-check";
import { type Accessor, createSignal, onCleanup } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createFocusTrap, getHotkeyHandler } from "#/src/index.ts";
import { deepActiveElement } from "#/src/internal-active.ts";
import { expectNoAxeViolations } from "#/tests/support/accessibility.ts";
import { flush, mount, mountOn, record, unmount } from "#/tests/support/browser-harness.ts";
import {
  attached,
  button,
  focusedId,
  html,
  nextTask,
  settled,
  stylesheetArrives,
  tab,
} from "#/tests/support/dom.ts";
import {
  apply,
  changes,
  engineOrder,
  expectedAfter,
  type Kind,
  kinds,
  type Slot,
  type Step,
} from "#/tests/support/tab-order.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  booleansIn,
  keyOf,
  numberIn,
  stringIn,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";

async function trapped(container: HTMLElement, active?: Accessor<boolean>): Promise<void> {
  mountOn(() => createFocusTrap(active), container);
  await nextTask();
}

async function walk(keys: readonly ("tab" | "shift")[]): Promise<string[]> {
  const seen: string[] = [];
  for (const key of keys) {
    await tab(key === "shift");
    seen.push(focusedId());
  }
  return seen;
}

function deepFocusedId(): string {
  const active = deepActiveElement(document);
  return active === null || active === document.body ? "nothing" : active.id;
}

async function walkDeep(keys: readonly ("tab" | "shift")[]): Promise<string[]> {
  const seen: string[] = [];
  for (const key of keys) {
    await tab(key === "shift");
    seen.push(deepFocusedId());
  }
  return seen;
}

test("when it turns on, focus moves on the next task to the element marked data-autofocus, else the first tab stop, else the first focusable element, else the container", async () => {
  const marked = html(
    `<div><button id="first">First</button><input id="marked" data-autofocus aria-label="Marked"></div>`,
  );
  const plain = html(`<div><span id="text">Text</span><button id="stop">Stop</button></div>`);
  const programmatic = html(`<div><span id="only" tabindex="-1">Only</span></div>`);
  const container = html(`<div id="container" tabindex="-1"><span>Nothing to focus</span></div>`);
  const seen: string[] = [];

  for (const region of [marked, plain, programmatic, container]) {
    mountOn(() => createFocusTrap(), region);
    expect(focusedId(), "focus moves on the next task, not at once").toBe(seen.at(-1) ?? "nothing");
    await nextTask();
    seen.push(focusedId());
    unmount();
  }
  expect(seen).toEqual(["marked", "stop", "only", "container"]);
});

test("the first focus passes over an element that does not take it, such as a link without href, and lands on an editable element", async () => {
  button("opener").focus();
  const anchored = html(
    `<div role="dialog" aria-label="Notes"><a id="top" name="top"></a><h2>Notes</h2><button id="a">A</button></div>`,
  );
  await trapped(anchored);
  const first = focusedId();
  unmount();
  const editor = html(
    `<div role="dialog" aria-label="Compose"><div id="editor" contenteditable aria-label="Message"></div><button id="send">Send</button></div>`,
  );
  await trapped(editor);

  expect([first, focusedId()]).toEqual(["a", "editor"]);
});

test("the first focus does not scroll an element already in view, and scrolls one outside the viewport into view", async () => {
  const visible = html(`<div><button id="visible">Visible</button></div>`);
  await trapped(visible);
  expect(window.scrollY).toBe(0);
  unmount();
  html(`<div style="height: 3000px"></div>`);
  const below = html(`<div><button id="below">Below</button></div>`);

  await trapped(below);
  const box = below.getBoundingClientRect();
  expect(focusedId()).toBe("below");
  expect(box.top).toBeGreaterThanOrEqual(0);
  expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
  window.scrollTo(0, 0);
});

const outsideTheView: readonly [string, { left: number; top: number }][] = [
  ["above", { left: 1100, top: 500 }],
  ["below", { left: 1100, top: 2500 }],
  ["to the left", { left: 500, top: 1100 }],
  ["to the right", { left: 2500, top: 1100 }],
];

for (const [side, { left, top }] of outsideTheView) {
  test(`the first focus brings an element ${side} of the viewport to its nearest edge`, async () => {
    const page = html(`<div style="position: absolute; inset: 0; width: 4000px; height: 4000px">
      <div id="dialog"><button id="target" style="position: absolute; width: 40px; height: 20px">T</button></div>
    </div>`);
    const target = document.getElementById("target") as HTMLElement;
    Object.assign(target.style, { left: `${left}px`, top: `${top}px` });
    window.scrollTo(1000, 1000);

    await trapped(page.querySelector("#dialog") as HTMLElement);
    const { clientWidth, clientHeight } = document.documentElement;
    const seen = [Math.round(window.scrollX), Math.round(window.scrollY)];
    window.scrollTo(0, 0);
    expect(focusedId()).toBe("target");
    expect(seen).toEqual([
      left === 500 ? 500 : left === 2500 ? 2540 - clientWidth : 1000,
      top === 500 ? 500 : top === 2500 ? 2520 - clientHeight : 1000,
    ]);
  });
}

test("the first focus scrolls no box of its own that hides the element inside the viewport, nor to a container with no stop", async () => {
  const scroller = html(
    `<div style="height: 40px; overflow: auto"><div style="height: 200px"></div><button id="hidden">Hidden</button></div>`,
  );
  await trapped(scroller);
  expect([focusedId(), scroller.scrollTop]).toEqual(["hidden", 0]);
  unmount();
  html(`<div style="height: 3000px"></div>`);

  await trapped(html(`<div id="container" tabindex="-1">Text</div>`));
  expect([focusedId(), window.scrollY]).toEqual(["container", 0]);
});

test("Tab and Shift+Tab inside are the trap's: it prevents them, moves focus to the next stop and wraps at both ends", async () => {
  button("before");
  const region = html(
    `<div><button id="a">A</button><input id="b" aria-label="B"><textarea id="c" aria-label="C"></textarea></div>`,
  );
  button("after");
  await trapped(region);
  const keys = record(window, "keydown");

  expect(await walk(["tab", "tab", "tab", "shift", "shift", "shift"])).toEqual([
    "b",
    "c",
    "a",
    "c",
    "b",
    "a",
  ]);
  expect(keys.filter(({ key }) => key === "Tab").map((event) => event.defaultPrevented)).toEqual([
    true,
    true,
    true,
    true,
    true,
    true,
  ]);
});

test("at the edges it passes over an element that does not take focus, such as a link without href, for the next one", async () => {
  button("before");
  const region = html(
    `<div><a id="leading">Leading</a><button id="a">A</button><button id="b">B</button><a id="trailing">Trailing</a></div>`,
  );
  button("after");
  await trapped(region);

  expect(focusedId()).toBe("a");
  expect(await walk(["tab", "tab", "shift", "shift"])).toEqual(["b", "a", "b", "a"]);
});

test("Tab reaches the stops inside an open shadow root and an editable element, and so does a wrap", async () => {
  button("before");
  const region = html(
    `<div><div id="host"></div><button id="a">A</button><div id="editor" contenteditable aria-label="Editor"></div></div>`,
  );
  button("after");
  const shadow = (region.querySelector("#host") as HTMLElement).attachShadow({ mode: "open" });
  shadow.innerHTML = `<button id="s1">S1</button><button id="s2">S2</button>`;
  await trapped(region);
  const seen: string[] = [];

  for (const backwards of [false, false, false, false, true, true]) {
    await tab(backwards);
    seen.push(shadow.activeElement?.id ?? focusedId());
  }
  expect(seen).toEqual(["s2", "a", "editor", "s1", "editor", "a"]);
});

test("focus that a click, a script or a frame takes outside stays there, Tab from there is the browser's, and once focus is inside again the trap holds Tab again", async () => {
  const before = button("before");
  html(`<input id="field" aria-label="Field">`);
  const region = html(`<div><button id="a">A</button><button id="b">B</button></div>`);
  const after = button("after");
  button("last");
  const frame = attached(document.createElement("iframe"));
  frame.srcdoc = `<button id="inner">Inner</button>`;
  await new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
  await trapped(region);
  const keys = record(window, "keydown");
  const seen: string[] = [];

  await userEvent.click(after);
  seen.push(focusedId(), ...(await walk(["tab"])));
  before.focus();
  seen.push(focusedId());
  await userEvent.type(document.getElementById("field") as HTMLElement, "typed");
  await nextTask();
  seen.push(focusedId(), (document.getElementById("field") as HTMLInputElement).value);
  frame.contentDocument?.getElementById("inner")?.focus();
  await nextTask();
  seen.push(focusedId());
  document.getElementById("b")?.focus();
  seen.push(...(await walk(["tab", "shift"])));
  expect(seen).toEqual(["after", "last", "before", "field", "typed", "IFRAME", "a", "b"]);
  expect(keys.filter(({ key }) => key === "Tab").map((event) => event.defaultPrevented)).toEqual([
    false,
    true,
    true,
  ]);
});

test("Tab selects the text of an input it reaches, and leaves the selection a focus handler of the input makes", async () => {
  const region = html(
    `<div><button id="a">A</button><input id="b" value="whole" aria-label="B"><input id="c" value="report.pdf" aria-label="C"></div>`,
  );
  const second = region.querySelector("#c") as HTMLInputElement;
  second.addEventListener("focus", () => second.setSelectionRange(0, 6));
  await trapped(region);
  const selected: (string | undefined)[] = [];
  for (let press = 0; press < 2; press += 1) {
    await tab();
    const active = document.activeElement as HTMLInputElement;
    selected.push(active.value.slice(active.selectionStart ?? 0, active.selectionEnd ?? 0));
  }

  expect(selected).toEqual(["whole", "report"]);
});

test("a radio group is one stop: Tab enters it at its checked radio, or at the first or the last where none is checked, and leaves it from any of its radios", async () => {
  const region = html(`<div>
    <button id="a">A</button>
    <input type="radio" name="checked" id="c1" aria-label="C1"><input type="radio" name="checked" id="c2" checked aria-label="C2">
    <input type="radio" name="plain" id="p1" aria-label="P1"><input type="radio" name="plain" id="p2" aria-label="P2"><input type="radio" name="plain" id="p3" aria-label="P3">
    <button id="b">B</button>
  </div>`);
  await trapped(region);
  const seen = await walk(["tab", "tab", "tab", "shift", "shift"]);
  document.getElementById("p2")?.focus();
  seen.push(...(await walk(["tab"])));
  document.getElementById("p2")?.focus();
  seen.push(...(await walk(["shift"])));

  expect(seen).toEqual(["c2", "p1", "b", "p3", "c2", "b", "c2"]);
});

test("a stop with a positive tabindex comes first, and Tab from an element that is no stop goes to the next stop after it, or before it with Shift", async () => {
  const region = html(
    `<div><button id="a">A</button><button id="first" tabindex="1">First</button><span id="text" tabindex="-1">Text</span><button id="b">B</button></div>`,
  );
  await trapped(region);
  const seen = [focusedId(), ...(await walk(["tab", "tab", "tab"]))];
  document.getElementById("text")?.focus();
  seen.push(...(await walk(["tab"])));
  document.getElementById("text")?.focus();
  seen.push(...(await walk(["shift"])));

  expect(seen).toEqual(["first", "a", "b", "first", "b", "a"]);
});

test("a date input keeps the browser's Tab among its own fields, focus that Tab moves out of it stays in the trap, and a video with controls is a stop where the engine lets it take focus", async () => {
  button("before");
  const region = html(
    `<div><button id="a">A</button><video id="video" controls></video><input id="date" type="date" aria-label="Date"></div>`,
  );
  button("after");
  const video = region.querySelector("video") as HTMLVideoElement;
  video.focus();
  const takingFocus = document.activeElement === video ? ["a", "date", "video"] : ["a", "date"];
  await trapped(region);
  const inside: boolean[] = [];
  const reached = new Set<string>();

  for (let press = 0; press < 24; press += 1) {
    await tab();
    await nextTask();
    inside.push(region.contains(document.activeElement));
    reached.add(focusedId());
  }
  expect(inside).not.toContain(false);
  expect([...reached].sort()).toEqual(takingFocus);
});

test("a frame inside the trap is a stop, and once Tab runs out of the page in it, focus goes where the browser sends it", async () => {
  const region = html(
    `<div><button id="a">A</button><iframe id="frame" title="Frame" srcdoc="<button>One</button>"></iframe></div>`,
  );
  button("after");
  const frame = region.querySelector("iframe");
  await new Promise((resolve) => frame?.addEventListener("load", resolve, { once: true }));
  await trapped(region);

  expect(await walk(["tab", "tab", "tab"])).toEqual(["frame", "frame", "after"]);
});

test("with no stop that takes focus, Tab and Shift+Tab leave focus on the container", async () => {
  button("before");
  const region = html(`<div id="container" tabindex="-1"><button disabled>Off</button></div>`);
  button("after");
  await trapped(region);

  expect(await walk(["tab", "shift"])).toEqual(["container", "container"]);
});

test("with no stop left but focus on an element that stopped being one, Tab and Shift+Tab leave focus on that element", async () => {
  button("before");
  const region = html(`<div id="container" tabindex="-1"><button id="only">Only</button></div>`);
  button("after");
  await trapped(region);
  const seen = [focusedId()];
  document.getElementById("only")?.setAttribute("tabindex", "-1");

  seen.push(...(await walk(["tab", "shift"])));
  expect(seen).toEqual(["only", "only", "only"]);
});

test("after the focused element is removed, focus is on nothing and Tab is the browser's, which goes on from where that element was: to the next stop of the trap, or outside past the last one", async () => {
  button("before");
  html(
    `<div id="region"><button id="a">A</button><button id="b">B</button><button id="c">C</button></div>`,
  );
  button("after");
  await trapped(document.getElementById("region") as HTMLElement);
  const keys = record(window, "keydown");
  const seen: string[] = [];

  document.getElementById("a")?.remove();
  seen.push(focusedId(), ...(await walk(["tab", "tab"])));
  document.getElementById("c")?.remove();
  seen.push(focusedId(), ...(await walk(["tab"])));
  expect(seen).toEqual(["nothing", "b", "c", "nothing", "after"]);
  expect(keys.filter(({ key }) => key === "Tab").map((event) => event.defaultPrevented)).toEqual([
    false,
    true,
    false,
  ]);
});

test("a stylesheet that arrives after the trap turns on and hides the element it focused leaves the trap as removing that element does: Tab moves to B and C, Tab from C wraps to B, the first stop that shows, and Shift+Tab from B wraps to C", async () => {
  button("before");
  const region = html(
    `<div><button id="a">A</button><button id="b">B</button><button id="c">C</button></div>`,
  );
  button("after");
  await trapped(region);
  expect(focusedId()).toBe("a");

  stylesheetArrives("#a { display: none; }");
  expect(await walk(["tab", "tab", "tab", "shift"])).toEqual(["b", "c", "b", "c"]);
});

test("a widget inside that handles Tab with Solid's onKeyDown keeps it, and focus stays where the widget leaves it", async () => {
  const root = attached(document.createElement("div"));
  const inserted: string[] = [];
  mount(() => {
    const dispose = render(() => {
      const trap = createFocusTrap();
      return (
        <div ref={trap} role="dialog" aria-label="Snippet">
          <button id="first">First</button>
          <textarea
            id="code"
            aria-label="Code"
            onKeyDown={getHotkeyHandler([["Tab", () => inserted.push("tab")]])}
          />
          <button id="last">Last</button>
        </div>
      );
    }, root);
    onCleanup(dispose);
  });
  await nextTask();

  document.getElementById("code")?.focus();
  await tab();
  expect([focusedId(), inserted]).toEqual(["code", ["tab"]]);
});

test("of two nested traps the inner one holds Tab while focus is in it, the outer one while focus is beside it, and once the inner one is off the outer one holds Tab throughout", async () => {
  button("before");
  const outer = html(
    `<div><button id="outer-a">Outer A</button><div id="inner"><button id="inner-a">Inner A</button><button id="inner-b">Inner B</button></div><button id="outer-b">Outer B</button></div>`,
  );
  button("after");
  const [innerActive, setInnerActive] = createSignal(true);
  await trapped(outer);
  await trapped(outer.querySelector("#inner") as HTMLElement, innerActive);
  const seen = [focusedId(), ...(await walk(["tab", "tab", "shift", "shift"]))];
  document.getElementById("outer-b")?.focus();
  seen.push(...(await walk(["tab"])));
  document.getElementById("inner-a")?.focus();

  setInnerActive(false);
  flush();
  seen.push(...(await walk(["tab", "tab", "tab"])));
  expect(seen).toEqual([
    "inner-a",
    "inner-b",
    "inner-a",
    "inner-b",
    "inner-a",
    "outer-a",
    "inner-b",
    "outer-b",
    "outer-a",
  ]);
});

test("of two traps side by side, the one turned on last takes focus, and each holds Tab while focus is in it", async () => {
  button("before");
  const below = html(
    `<div role="dialog" aria-label="Settings"><button id="below-a">Below A</button><button id="below-b">Below B</button></div>`,
  );
  const top = html(
    `<div role="dialog" aria-label="Confirm"><button id="top-a">Top A</button><button id="top-b">Top B</button></div>`,
  );
  button("after");
  mountOn(() => createFocusTrap(), below);
  mountOn(() => createFocusTrap(), top);
  await nextTask();
  const seen = [focusedId(), ...(await walk(["tab", "tab", "shift"]))];
  await userEvent.click(document.getElementById("below-b") as HTMLElement);
  seen.push(focusedId(), ...(await walk(["tab", "shift"])));

  expect(seen).toEqual(["top-a", "top-b", "top-a", "top-b", "below-b", "below-a", "below-b"]);
});

test("active is live: off, it moves no focus; on, it moves focus in and holds it; off again, Tab leaves", async () => {
  const region = html(`<div><button id="a">A</button><button id="b">B</button></div>`);
  button("outside");
  const [active, setActive] = createSignal(false);
  await trapped(region, active);
  const seen: string[] = [focusedId()];

  setActive(true);
  flush();
  await nextTask();
  seen.push(focusedId(), ...(await walk(["tab", "tab"])));
  setActive(false);
  flush();
  seen.push(...(await walk(["tab", "tab"])));
  expect(seen).toEqual(["nothing", "a", "b", "a", "b", "outside"]);
});

test("a container inside a shadow root keeps focus there", async () => {
  const host = attached(document.createElement("div"));
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `<div><button id="a">A</button><button id="b">B</button></div>`;
  button("outside");
  await trapped(shadow.firstElementChild as HTMLElement);
  const seen: string[] = [];

  for (let press = 0; press < 3; press += 1) {
    await tab();
    seen.push(shadow.activeElement?.id ?? focusedId());
  }
  expect(seen).toEqual(["b", "a", "b"]);
});

function pressing(target: Element, init: KeyboardEventInit): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key: "Tab",
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

const noFocusMoves: readonly [string, KeyboardEventInit][] = [
  ["composing", { isComposing: true }],
  ["key code 229", { keyCode: 229 }],
  ["Ctrl", { ctrlKey: true }],
  ["Alt", { altKey: true }],
  ["Meta", { metaKey: true }],
];

test("a Tab press that is no focus move, while an input method composes or with Ctrl, Alt or Meta held, is left alone, and focus a widget moves on it stays where the widget put it", async () => {
  const outside = button("outside");
  const region = html(
    `<div><input id="a" aria-label="A"><div id="tabs"><button id="b">B</button></div></div>`,
  );
  region.querySelector("#tabs")?.addEventListener("keydown", (event) => {
    event.stopPropagation();
    outside.focus();
  });
  await trapped(region);
  const seen: (string | boolean)[][] = [];

  for (const [name, init] of noFocusMoves) {
    const field = document.getElementById("a") as HTMLElement;
    field.focus();
    const { defaultPrevented } = pressing(field, init);
    const after = focusedId();
    const inner = document.getElementById("b") as HTMLElement;
    inner.focus();
    pressing(inner, init);
    await nextTask();
    seen.push([name, defaultPrevented, after, focusedId()]);
  }
  expect(seen).toEqual(noFocusMoves.map(([name]) => [name, false, "a", "outside"]));
});

test("a Tab that a date input keeps is the browser's: the trap does not prevent it, and focus the browser leaves there stays", async () => {
  const region = html(
    `<div><button id="a">A</button><input id="date" type="date" aria-label="Date"></div>`,
  );
  await trapped(region);
  const date = document.getElementById("date") as HTMLElement;
  date.focus();

  const { defaultPrevented } = pressing(date, {});
  await nextTask();
  expect([defaultPrevented, focusedId()]).toEqual([false, "date"]);
});

test("a widget that prevents Tab, stops it and moves focus to an element inside keeps focus there", async () => {
  const region = html(
    `<div><button id="a">A</button><button id="b">B</button><button id="c">C</button></div>`,
  );
  await trapped(region);
  region.addEventListener("keydown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    document.getElementById("c")?.focus();
  });

  pressing(document.getElementById("a") as HTMLElement, {});
  await nextTask();
  expect(focusedId()).toBe("c");
});

const afterTabFromADate: readonly [string, (turnOff: () => void) => void, string][] = [
  ["the trap turns off", (turnOff) => turnOff(), "outside"],
  [
    "a second Tab moves focus on",
    () => {
      document.getElementById("b")?.focus();
      pressing(document.getElementById("b") as HTMLElement, {});
    },
    "c",
  ],
  [
    "another key is pressed",
    () => pressing(document.getElementById("outside") as HTMLElement, { key: "x" }),
    "a",
  ],
];

for (const [what, happens, focused] of afterTabFromADate) {
  test(`where ${what} before the trap has looked where Tab from a date input went, focus ends on ${focused}`, async () => {
    const outside = button("outside");
    const region = html(
      `<div><input id="date" type="date" aria-label="Date"><button id="a">A</button><button id="b">B</button><button id="c">C</button></div>`,
    );
    const [active, setActive] = createSignal(true);
    await trapped(region, active);
    const date = document.getElementById("date") as HTMLElement;
    date.focus();

    pressing(date, {});
    outside.focus();
    happens(() => {
      setActive(false);
      flush();
    });
    await nextTask();
    expect(focusedId()).toBe(focused);
  });
}

test("radio groups of one name in two shadow roots are two stops", async () => {
  const region = html(
    `<div><button id="a">A</button><div class="host"></div><div class="host"></div><button id="z">Z</button></div>`,
  );
  for (const [index, host] of region.querySelectorAll(".host").entries()) {
    host.attachShadow({
      mode: "open",
    }).innerHTML = `<input type="radio" name="size" id="g${index}x" aria-label="X"><input type="radio" name="size" id="g${index}y" aria-label="Y">`;
  }
  await trapped(region);

  expect(await walkDeep(["tab", "tab", "tab", "tab", "shift", "shift"])).toEqual([
    "g0x",
    "g1x",
    "z",
    "a",
    "z",
    "g1y",
  ]);
});

test("an element in a slot is a stop at the slot's place, one in no slot is none, and a trap around the slot holds Tab from it", async () => {
  button("before");
  const region = html(
    `<div><button id="a">A</button><div id="host"><button id="light" slot="middle">Light</button><button id="unslotted" slot="none">Unslotted</button></div></div>`,
  );
  button("after");
  const shadow = (region.querySelector("#host") as HTMLElement).attachShadow({ mode: "open" });
  shadow.innerHTML = `<div><button id="s1">S1</button><slot name="middle"><button id="hidden-fallback">Hidden</button></slot><button id="s2">S2</button><slot name="end"><button id="fallback">Fallback</button></slot></div>`;
  await trapped(region);
  const around = await walkDeep(["tab", "tab", "tab", "tab", "tab", "shift", "shift", "shift"]);
  unmount();
  await trapped(shadow.firstElementChild as HTMLElement);
  const within = await walkDeep(["tab", "tab", "tab", "tab", "shift"]);

  expect(around).toEqual(["s1", "light", "s2", "fallback", "a", "fallback", "s2", "light"]);
  expect(within).toEqual(["light", "s2", "fallback", "s1", "fallback"]);
});

function shadowIn(region: HTMLElement, init: ShadowRootInit, content: string): void {
  const host = region.querySelector("#host") as HTMLElement;
  host.attachShadow(init).innerHTML = content;
}

test("a shadow host that delegates its focus is no stop of its own, so Shift+Tab goes on past it", async () => {
  const region = html(
    `<div><button id="a">A</button><div id="host" tabindex="0"></div><button id="z">Z</button></div>`,
  );
  shadowIn(
    region,
    { mode: "open", delegatesFocus: true },
    `<button id="i">I</button><button id="j">J</button>`,
  );
  await trapped(region);

  expect(await walkDeep(["shift", "shift", "shift", "shift", "tab", "tab", "tab"])).toEqual([
    "z",
    "j",
    "i",
    "a",
    "i",
    "j",
    "z",
  ]);
});

for (const [name, light, content] of [
  [
    "a shadow host with a negative tabindex",
    `<div id="host" tabindex="-1"></div>`,
    `<button id="i">I</button><button id="j">J</button>`,
  ],
  [
    "a slot with a negative tabindex",
    `<div id="host"><button id="i">I</button><button id="j">J</button></div>`,
    `<slot tabindex="-1"></slot>`,
  ],
] as const) {
  test(`Tab passes over the stops of ${name}, and from a clicked one goes through them and on from there`, async () => {
    const region = html(`<div><button id="a">A</button>${light}<button id="z">Z</button></div>`);
    shadowIn(region, { mode: "open" }, content);
    await trapped(region);
    const past = await walkDeep(["tab", "shift"]);
    const clicked =
      region.querySelector<HTMLElement>("#i") ??
      (region.querySelector("#host")?.shadowRoot?.querySelector("#i") as HTMLElement);
    await userEvent.click(clicked);
    const forwards = await walkDeep(["tab", "tab"]);
    await userEvent.click(clicked);
    const backwards = await walkDeep(["shift"]);

    expect({ past, forwards, backwards }).toEqual({
      past: ["z", "a"],
      forwards: ["j", "z"],
      backwards: ["a"],
    });
  });
}

test("the first focus lands on an element inside a shadow host with a negative tabindex when the trap has no tab stop", async () => {
  const region = html(`<div><div id="host" tabindex="-1"></div></div>`);
  shadowIn(region, { mode: "open", delegatesFocus: true }, `<button id="i">I</button>`);
  await trapped(region);

  expect(deepFocusedId()).toBe("i");
});

test("a positive tabindex in a shadow root or a slot orders the stops of that scope alone", async () => {
  const region = html(
    `<div><button id="a">A</button><div id="host"><button id="l">L</button><button id="m" tabindex="1">M</button></div><button id="z">Z</button></div>`,
  );
  shadowIn(
    region,
    { mode: "open" },
    `<button id="i">I</button><slot></slot><button id="j" tabindex="2">J</button>`,
  );
  await trapped(region);

  expect(await walkDeep(["tab", "tab", "tab", "tab", "tab", "tab"])).toEqual([
    "j",
    "i",
    "m",
    "l",
    "z",
    "a",
  ]);
});

test("a trap in the document of a frame moves focus in on the next task and holds Tab there", async () => {
  const frame = attached(document.createElement("iframe"));
  frame.srcdoc = `<button id="before">Before</button><div><button id="a">A</button><input id="b" aria-label="B"></div><button id="after">After</button>`;
  await new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
  const page = frame.contentDocument as Document;
  frame.contentWindow?.focus();
  await trapped(page.querySelector("div") as HTMLElement);
  const seen = [page.activeElement?.id];

  for (const backwards of [false, false, true, true]) {
    await tab(backwards);
    seen.push(page.activeElement?.id);
  }
  expect(seen).toEqual(["a", "b", "a", "b", "a"]);
});

test("a trapped dialog, with focus inside it, has no WCAG 2.2 A or AA violation", async () => {
  const region = html(`<div role="dialog" aria-modal="true" aria-labelledby="title">
    <h2 id="title">Filters</h2>
    <label for="query">Query</label><input id="query" type="search">
    <fieldset><legend>Size</legend>
      <label><input type="radio" name="size" checked> Small</label>
      <label><input type="radio" name="size"> Large</label>
    </fieldset>
    <button type="button">Apply</button>
  </div>`);
  await trapped(region);
  await tab();

  expect(region.contains(document.activeElement)).toBe(true);
  await expectNoAxeViolations(region);
});

const step: fc.Arbitrary<Step> = fc.oneof(
  { weight: 3, arbitrary: fc.record({ type: fc.constant("tab"), backwards: fc.boolean() }) },
  fc.record({ type: fc.constant("add"), at: fc.nat(), kind: fc.constantFrom(...kinds) }),
  fc.record({ type: fc.constant("remove"), at: fc.nat() }),
  fc.record({ type: fc.constant("toggle"), at: fc.nat(), change: fc.constantFrom(...changes) }),
) as fc.Arbitrary<Step>;

const focusOnAnElementThatStoppedBeingTheOnlyStop: [Kind[], Step[]] = [
  ["button"],
  [
    { type: "toggle", at: 0, change: "minus" },
    { type: "tab", backwards: false },
  ],
];

async function followTheEngineOrder(steps: readonly Step[], initial: readonly Kind[]) {
  document.body.replaceChildren();
  html(`<button>Before</button>`);
  const container = html(`<div id="trap" tabindex="-1" aria-label="Trap"></div>`);
  const mirrorStart = html(`<button>Mirror start</button>`);
  const mirror = html(`<div aria-label="Mirror"></div>`);
  html(`<button>Mirror end</button>`);
  html(`<button>After</button>`);
  const slots: Slot[] = [];
  const mirrored: Slot[] = [];
  for (const [index, kind] of initial.entries()) {
    apply({ type: "add", at: index, kind }, slots, container, `trap start ${index}`);
    apply({ type: "add", at: index, kind }, mirrored, mirror, `mirror start ${index}`);
  }
  let order = await engineOrder(mirrorStart, mirrored);
  await trapped(container);
  try {
    for (const [index, current] of steps.entries()) {
      if (current.type !== "tab") {
        const before = document.activeElement;
        apply(current, mirrored, mirror, `mirror step ${index}`);
        order = await engineOrder(mirrorStart, mirrored);
        if (before instanceof HTMLElement && before !== document.body) before.focus();
        else (document.activeElement as HTMLElement | null)?.blur();
        apply(current, slots, container, `trap step ${index}`);
        await settled();
        if (!container.contains(document.activeElement)) container.focus();
        continue;
      }
      const expected = expectedAfter(
        document.activeElement,
        current.backwards,
        order,
        slots,
        container,
      );
      await tab(current.backwards);
      expect(document.hasFocus(), "the trap's document keeps focus").toBe(true);
      expect(container.contains(document.activeElement), "focus stays in the trap").toBe(true);
      if (expected !== undefined) {
        expect(document.activeElement, "focus lands where the engine's order says").toBe(expected);
      }
    }
  } finally {
    unmount();
  }
}

test(
  "for generated Tab and Shift+Tab presses with focus inside, among stops that are added, removed, disabled, hidden, made inert or given a negative tabindex, focus stays in the trap and in its document and lands where the engine's own Tab order says",
  { tags: ["rule:focus-trap-keeps-off"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(
        fc.array(fc.constantFrom(...kinds), { minLength: 0, maxLength: 4 }),
        fc.array(step, { minLength: 1, maxLength: 12 }),
        (initial, steps) => followTheEngineOrder(steps, initial),
      ),
      { numRuns: 25, examples: [focusOnAnElementThatStoppedBeingTheOnlyStop] },
    );
  },
);

test("Shift+Tab from the container keeps focus in the trap with the document selection at its start, where an engine that starts Tab from the selection would leave the document", async () => {
  button("before");
  const region = html(
    `<div id="container" tabindex="-1"><p id="words">Words to select</p><button id="a">A</button><button id="b">B</button></div>`,
  );
  button("after");
  await trapped(region);
  const seen: string[] = [];

  await userEvent.click(document.getElementById("words") as HTMLElement);
  seen.push(focusedId(), ...(await walk(["shift"])));
  region.focus();
  document.getSelection()?.collapse(region, 0);
  seen.push(...(await walk(["shift"])));
  expect(seen).toEqual(["container", "b", "b"]);
});

const tabHold = await modelGraph("formal/focus/TabHold.tla.ts");
const inTabHold = "the tab hold replay";
const trapIsOnAfter = new Map([
  ["turnOn", true],
  ["turnOnAsFocusMoves", true],
  ["turnOff", false],
]);
const lastStops: Record<string, string> = {
  outer: "outer-2",
  inner: "inner-2",
  beside: "beside-2",
  outside: "outside",
};

function nextStopIn(holder: string, place: string): string {
  return holder === "outer" && place === "inner" ? "outer-2" : `${holder}-1`;
}

test(
  "every step the tab hold model takes: focus goes where a click, a script or a trap that turns on puts it and stays there, also when it moved inside that trap before the next task, Tab moves it to the next stop of the trap the model names, and where the model names the browser no trap prevents Tab",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    button("outside");
    const outer = html(
      `<div><button id="outer-1">Outer 1</button><div><button id="inner-1">Inner 1</button><button id="inner-2">Inner 2</button></div><button id="outer-2">Outer 2</button></div>`,
    );
    const regions = new Map([
      ["inner", outer.querySelector("div") as HTMLElement],
      ["outer", outer],
      [
        "beside",
        html(
          `<div><button id="beside-1">Beside 1</button><button id="beside-2">Beside 2</button></div>`,
        ),
      ],
    ]);
    button("after");
    const switches = new Map(
      Array.from(regions, ([trap, region]) => {
        const [on, setOn] = createSignal(false);
        mountOn(() => createFocusTrap(on), region);
        return [trap, setOn] as const;
      }),
    );
    const placeOfFocus = () =>
      focusedId() === "nothing"
        ? "body"
        : (Array.from(regions).find(([, region]) => region.contains(document.activeElement))?.[0] ??
          "outside");
    const putFocus = (place: string) => {
      if (place === "body") (document.activeElement as HTMLElement | null)?.blur();
      else document.getElementById(lastStops[place])?.focus();
    };
    const keys = record(window, "keydown");
    const take = async (edge: GraphEdge): Promise<{ expected: string; seen: string }> => {
      const { focus, tabHeldBy } = varsOf(tabHold, edge.to);
      const place = stringIn(focus, inTabHold);
      if (edge.action === "pressTab") {
        putFocus(place);
        await tab();
        const holder = stringIn(tabHeldBy, inTabHold);
        const seen = keys.at(-1)?.defaultPrevented === true ? focusedId() : "browser";
        putFocus(place);
        return { expected: holder === "browser" ? holder : nextStopIn(holder, place), seen };
      }
      const isOn = trapIsOnAfter.get(edge.action);
      if (isOn === undefined) {
        putFocus(place);
      } else {
        const [trap, movedTo] = edge.parameters.map((name) => stringIn(name, inTabHold));
        const turn = switches.get(trap);
        if (turn === undefined) throw new Error(`the page takes no step ${edge.label}.`);
        turn(isOn);
        flush();
        if (movedTo !== undefined) putFocus(movedTo);
      }
      await nextTask();
      return { expected: place, seen: placeOfFocus() };
    };
    const disagreements: string[] = [];
    const [start] = tabHold.initial;
    let at = start.id;
    for (const from of reachedFrom(tabHold, start.id)) {
      for (const edge of tabHold.out.get(from) ?? []) {
        for (const step of pathBetween(tabHold, at, from)) await take(step);
        const { expected, seen } = await take(edge);
        at = edge.to;
        if (seen !== expected) {
          disagreements.push(
            `${keyOf(varsOf(tabHold, from))}, ${edge.label}: the model expects ${expected}, the page shows ${seen}`,
          );
        }
      }
    }
    expect(disagreements).toEqual([]);
  },
);

const tabStep = await modelGraph("formal/focus/TabStep.tla.ts");
const inTabStep = "the tab step replay";

function placeIn(vars: Vars): string {
  const from = numberIn(vars.from, inTabStep);
  if (booleanIn(vars.atStop, inTabStep)) return `stop-${from}`;
  return from === 0 ? "container" : `between-${from}`;
}

for (const backwards of [false, true]) {
  test(
    `every step the tab step model takes for ${backwards ? "Shift+Tab" : "Tab"}, with each list of up to three stops that take focus or not: focus goes where the model says`,
    { tags: ["rule:restated-model-tied"] },
    async () => {
      const disagreements: string[] = [];
      for (const start of tabStep.initial) {
        if (booleanIn(start.vars.backwards, inTabStep) !== backwards) continue;
        const [edge] = tabStep.out.get(start.id) ?? [];
        if (edge === undefined)
          throw new Error(`the model takes no step from ${keyOf(start.vars)}.`);
        const stops = booleansIn(start.vars.stops, inTabStep);
        const region = html(
          `<div id="container" tabindex="-1">${stops
            .map((takes, index) => {
              const tag = takes ? "button" : "a";
              const at = index + 1;
              return `<${tag} id="stop-${at}">${at}</${tag}><span id="between-${at}" tabindex="-1">after ${at}</span>`;
            })
            .join("")}</div>`,
        );
        await trapped(region);
        const place = placeIn(start.vars);
        document.getElementById(place)?.focus();
        expect(focusedId(), "focus starts where the model has it").toBe(place);
        await tab(backwards);
        const at = numberIn(varsOf(tabStep, edge.to).at, inTabStep);
        const expected = at === 0 ? place : `stop-${at}`;
        if (focusedId() !== expected) {
          disagreements.push(
            `with stops ${keyOf(stops)} from ${place}: the model expects ${expected}, the page shows ${focusedId()}`,
          );
        }
        unmount();
        document.body.replaceChildren();
      }
      expect(disagreements).toEqual([]);
    },
  );
}

const atAnEdge: readonly [string, () => { left: number; top: number }][] = [
  ["top", () => ({ left: 1100, top: 1000 })],
  ["left", () => ({ left: 1000, top: 1100 })],
  ["bottom", () => ({ left: 1100, top: 1000 + window.innerHeight - 20 })],
  ["right", () => ({ left: 1000 + window.innerWidth - 40, top: 1100 })],
];

for (const [edge, place] of atAnEdge) {
  test(`the first focus does not scroll an element at the ${edge} edge of the viewport, whatever its scroll margin`, async () => {
    const page = html(`<div style="position: absolute; inset: 0; width: 4000px; height: 4000px">
      <div id="dialog"><button id="target" style="position: absolute; width: 40px; height: 20px; scroll-margin: 50px">T</button></div>
    </div>`);
    const { left, top } = place();
    const target = document.getElementById("target") as HTMLElement;
    Object.assign(target.style, { left: `${left}px`, top: `${top}px` });
    window.scrollTo(1000, 1000);

    await trapped(page.querySelector("#dialog") as HTMLElement);
    const seen = [window.scrollX, window.scrollY];
    window.scrollTo(0, 0);
    expect(focusedId()).toBe("target");
    expect(seen).toEqual([1000, 1000]);
  });
}

test("focus that a handler inside moves out of the trap on Tab, without stopping the key, stays outside", async () => {
  const outside = button("outside");
  const region = html(`<div><button id="a">A</button><button id="b">B</button></div>`);
  await trapped(region);
  region.addEventListener("keydown", () => outside.focus());

  pressing(document.getElementById("a") as HTMLElement, {});
  await nextTask();
  expect(focusedId()).toBe("outside");
});
