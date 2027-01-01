import { createSignal } from "solid-js";
import { expect, expectTypeOf, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, keyOf, stringIn } from "../../../scripts/formal/tla-value.ts";
import { createClickOutside } from "#/src/index.ts";
import { flush, mount, mountOn, record, unmount } from "#/tests/support/browser-harness.ts";
import { box, button, nextTask, pointer, press, witnessed } from "#/tests/support/dom.ts";
import { modelGraph, pathBetween, varsOf } from "#/tests/support/model-graph.ts";

function region(label: string) {
  const inside = box(label);
  const calls: string[] = [];
  mountOn(() => createClickOutside((event) => calls.push(`${label}: ${event.type}`)), inside);
  return { inside, calls };
}

test("a press outside calls the handler with the pointerup, and a press inside does not", async () => {
  const { inside, calls } = region("menu");
  const outside = box("page");

  await press(inside);
  await press(outside);
  expect(calls).toEqual(["menu: pointerup"]);
});

test("a press that starts inside and ends outside, or starts outside and ends inside, does nothing", async () => {
  const { inside, calls } = region("menu");
  const outside = box("page");

  await press(inside, outside);
  await press(outside, inside);
  expect(calls).toEqual([]);
});

test("a press that the browser cancels, as when a touch starts a scroll, does nothing, and the cancel ends only its own pointer", () => {
  const { calls } = region("menu");
  const outside = box("page");

  pointer("pointerdown", outside, 1);
  pointer("pointercancel", outside, 1);
  pointer("pointerup", outside, 1);
  pointer("pointerdown", outside, 2);
  pointer("pointerdown", outside, 3);
  pointer("pointercancel", outside, 3);
  pointer("pointerup", outside, 2);
  expect(calls).toEqual(["menu: pointerup"]);
});

test("a pointerup of another pointer than the one that pressed does not complete the press", () => {
  const { calls } = region("menu");
  const outside = box("page");

  pointer("pointerdown", outside, 1);
  pointer("pointerup", outside, 2);
  pointer("pointerup", outside, 1);
  expect(calls).toEqual(["menu: pointerup"]);
});

test("where a press starts is read before the page's handlers, so a pointerup an outside widget hid leaves nothing behind for a later press that a widget inside stops", async () => {
  const { inside, calls } = region("menu");
  const handle = box("drag handle", inside);
  handle.addEventListener("pointerdown", (event) => event.stopPropagation());
  const stopper = box("stops its pointerup");
  stopper.addEventListener("pointerup", (event) => event.stopPropagation());
  const elsewhere = box("page");

  await press(stopper);
  await press(handle, elsewhere);
  expect(calls).toEqual([]);
});

test("a press whose target a handler on its path removed from the page is never outside", () => {
  const { calls } = region("menu");
  const removedOnDown = box("removed when pressed");
  removedOnDown.addEventListener("pointerdown", () => removedOnDown.remove());
  const removedOnUp = box("removed when released");
  removedOnUp.addEventListener("pointerup", () => removedOnUp.remove());
  const stays = box("page");

  pointer("pointerdown", removedOnDown);
  pointer("pointerup", stays);
  pointer("pointerdown", removedOnUp);
  pointer("pointerup", removedOnUp);
  expect(calls).toEqual([]);
});

test("the handler's event follows the names listed, any event the document hears can be listed, and a name that is none is refused", () => {
  mount(() => {
    createClickOutside((event) => expectTypeOf(event).toEqualTypeOf<PointerEvent | FocusEvent>());
    createClickOutside(
      (event) => expectTypeOf(event).toEqualTypeOf<KeyboardEvent | FocusEvent>(),
      ["keydown", "focusin"],
    );
  });
  expectTypeOf<["keydwon"]>().not.toExtend<Parameters<typeof createClickOutside>[1]>();
});

test("a listed event that does not bubble runs the handler only with capture, and one sent to the document itself never does", () => {
  const calls: string[] = [];
  for (const capture of [false, true]) {
    const listed = () =>
      createClickOutside(
        (event) => calls.push(`${event.type}, capture ${capture}`),
        ["focus", "visibilitychange"],
        null,
        true,
        capture,
      );
    mountOn(listed, box("menu"));
  }

  button("elsewhere").focus();
  document.dispatchEvent(new Event("visibilitychange"));
  expect(calls).toEqual(["focus, capture true"]);
});

test("content in an open shadow root counts as inside its host", async () => {
  const host = box("host");
  const shadow = host.attachShadow({ mode: "open" });
  const button = document.createElement("button");
  button.textContent = "In the shadow";
  shadow.append(button);
  const calls: string[] = [];
  mountOn(() => createClickOutside(() => calls.push("outside")), host);

  await press(button);
  expect(calls).toEqual([]);
});

test("a region inside a closed shadow root tells a press that starts in it by its own listener", () => {
  const host = box("host");
  const shadow = host.attachShadow({ mode: "closed" });
  const inside = box("region in a closed root", shadow);
  const field = document.createElement("input");
  field.setAttribute("aria-label", "Field");
  shadow.append(field);
  const calls: string[] = [];
  mountOn(() => createClickOutside(() => calls.push("outside")), inside);
  const outside = box("page");

  for (const target of [inside, field, outside]) {
    pointer("pointerdown", target);
    pointer("pointerup", target);
  }
  expect(calls).toEqual(["outside", "outside"]);
});

test("with nodes, inside is every node in the list, the list is live, and a missing node makes every press count as inside", async () => {
  const first = box("first");
  const second = box("second");
  const outside = box("page");
  const [nodes, setNodes] = createSignal<readonly (Element | undefined)[]>([first]);
  const calls: string[] = [];
  mount(() => createClickOutside(() => calls.push("outside"), null, nodes));

  await press(second);
  setNodes([first, second]);
  flush();
  await press(first);
  await press(second);
  await press(outside);
  setNodes([first, undefined]);
  flush();
  await press(outside);
  expect(calls).toEqual(["outside", "outside"]);
});

test("enabled is live: turning it off removes the listeners, and turning it on adds them again", async () => {
  const inside = box("menu");
  const outside = box("page");
  const [enabled, setEnabled] = createSignal(false);
  const calls: string[] = [];
  mountOn(() => createClickOutside(() => calls.push("outside"), null, null, enabled), inside);

  await press(outside);
  setEnabled(true);
  flush();
  await press(outside);
  setEnabled(false);
  flush();
  await press(outside);
  expect(calls).toEqual(["outside"]);
});

test("with capture, an outside element that stops the press in its own handler does not hide it; without capture, it does", async () => {
  const stopper = box("stops propagation");
  stopper.addEventListener("pointerup", (event) => event.stopPropagation());
  const [capture, setCapture] = createSignal(true);
  const calls: string[] = [];
  mountOn(
    () =>
      createClickOutside(
        () => calls.push(capture() ? "capture" : "bubble"),
        null,
        null,
        true,
        capture,
      ),
    box("menu"),
  );

  await press(stopper);
  setCapture(false);
  flush();
  await press(stopper);
  expect(calls).toEqual(["capture"]);
});

test("a real press in a frame outside runs the handler with the window's blur, and one in a frame inside does not", async () => {
  const frame = (label: string, parent?: ParentNode) => {
    const element = document.createElement("iframe");
    element.title = label;
    (parent ?? document.body).append(element);
    return element;
  };
  const elsewhere = button("takes focus");
  await userEvent.click(elsewhere);
  await expect.poll(() => document.hasFocus()).toBe(true);
  const { inside, calls } = region("menu");
  const inner = frame("inside", inside);
  const outer = frame("outside");
  const blurs = record(window, "blur");

  await userEvent.click(inner);
  await expect.poll(() => document.activeElement).toBe(inner);
  await press(inside);
  elsewhere.focus();
  await userEvent.click(outer);
  await expect.poll(() => calls).toEqual(["menu: blur"]);
  await witnessed(blurs, (seen) => seen.some(({ target }) => target === window), "a lost focus");
});

test("with nodes, a real press in a frame inside any of them does not run the handler", async () => {
  const elsewhere = button("takes focus");
  await userEvent.click(elsewhere);
  await expect.poll(() => document.hasFocus()).toBe(true);
  const [first, second] = [box("first"), box("second")];
  const inner = document.createElement("iframe");
  inner.title = "inside";
  second.append(inner);
  const calls: string[] = [];
  mount(() =>
    createClickOutside(
      (event) => calls.push(event.type),
      null,
      () => [first, second],
    ),
  );
  const blurs = record(window, "blur");
  await userEvent.click(inner);
  await expect.poll(() => document.activeElement).toBe(inner);
  await witnessed(blurs, (seen) => seen.some(({ target }) => target === window), "a lost focus");
  await nextTask();
  expect(calls).toEqual([]);
});

test("a list of events tests each listed event on its own, whatever its default, and the handler gets that event", async () => {
  const inside = box("menu");
  const outside = box("page");
  const calls: string[] = [];
  mountOn(
    () =>
      createClickOutside(
        (event) =>
          calls.push(
            `${event.type} at ${event instanceof MouseEvent && event.clientX > 0 ? "a point" : "no point"}`,
          ),
        ["mousedown"],
      ),
    inside,
  );

  outside.addEventListener("mousedown", (event) => event.preventDefault());
  await press(outside, inside);
  await press(inside, outside);
  expect(calls).toEqual(["mousedown at a point"]);
});

test("an events list read again with the same names keeps the listeners in place", () => {
  const [tick, setTick] = createSignal(0);
  mountOn(
    () =>
      createClickOutside(
        () => undefined,
        () => (tick() >= 0 ? ["mousedown"] : []),
      ),
    box("menu"),
  );
  const added = vi.spyOn(EventTarget.prototype, "addEventListener");

  try {
    setTick(1);
    flush();
    setTick(2);
    flush();
    expect(added).not.toHaveBeenCalled();
  } finally {
    added.mockRestore();
  }
});

test("a region decides on its own: a press outside counts whatever its default, and the handler leaves the default alone", async () => {
  const { calls } = region("menu");
  const preventing = box("prevents its pointerup");
  const plain = box("page");
  preventing.addEventListener("pointerup", (event) => event.preventDefault());
  const pointerups = record(window, "pointerup");

  await press(preventing);
  await press(plain);
  expect(calls).toEqual(["menu: pointerup", "menu: pointerup"]);
  expect(pointerups.map((event) => event.defaultPrevented)).toEqual([true, false]);
});

test("of two nested regions, a press outside both calls both handlers, and a press inside the outer and outside the inner calls only the inner, in either order of attaching", async () => {
  const seen: string[][][] = [];
  for (const innerFirst of [false, true]) {
    document.body.replaceChildren();
    const outer = box("outer");
    const outerOnly = box("in the outer only", outer);
    const inner = box("inner", outer);
    const elsewhere = box("page");
    const calls: string[] = [];
    const attach = (name: string, element: HTMLElement) =>
      mountOn(() => createClickOutside(() => calls.push(name)), element);
    if (innerFirst) attach("inner", inner);
    attach("outer", outer);
    if (!innerFirst) attach("inner", inner);

    await press(inner);
    await press(outerOnly);
    const insideTheOuter = [...calls];
    calls.length = 0;
    await press(elsewhere);
    seen.push([insideTheOuter, [...calls].sort()]);
    unmount();
  }
  expect(seen).toEqual([
    [["inner"], ["inner", "outer"]],
    [["inner"], ["inner", "outer"]],
  ]);
});

test("a press inside a child layer portaled outside its parent's node calls only the parent's handler, until the parent passes the layer's node through nodes", async () => {
  const parent = box("parent");
  const elsewhere = box("page");
  const layer = box("portaled layer");
  const calls: string[] = [];
  mountOn(() => createClickOutside(() => calls.push("parent")), parent);
  mountOn(() => createClickOutside(() => calls.push("layer")), layer);

  await press(layer);
  expect(calls).toEqual(["parent"]);
  unmount();
  calls.length = 0;
  mount(() =>
    createClickOutside(
      () => calls.push("parent"),
      null,
      () => [parent, layer],
    ),
  );
  mountOn(() => createClickOutside(() => calls.push("layer")), layer);

  await press(layer);
  await press(parent);
  const insideEither = [...calls];
  calls.length = 0;
  await press(elsewhere);
  expect([insideEither, [...calls].sort()]).toEqual([["layer"], ["layer", "parent"]]);
});

const clickOutside = await modelGraph("formal/click-outside/ClickOutside.tla.ts");

function upOutsideFrom(state: string, name: string): GraphEdge {
  const step = clickOutside.out
    .get(state)
    ?.find(({ action, parameters }) => action === "upOutside" && parameters[0] === name);
  if (step === undefined) throw new Error(`the ${name} pointer cannot go up outside in ${state}.`);
  return step;
}

function modelledPage() {
  document.body.replaceChildren();
  const inside = box("inside");
  const hidden = box("inside a closed root", box("host").attachShadow({ mode: "closed" }));
  const outside = box("outside");
  const stopper = box("stops its pointerup");
  stopper.addEventListener("pointerup", (event) => event.stopPropagation());
  const calls: string[] = [];
  mount(() =>
    createClickOutside(
      (event) => calls.push(`pointer ${event instanceof PointerEvent ? event.pointerId : 0}`),
      null,
      [inside, hidden],
    ),
  );
  const pressed = new Map<number, Element>();
  const take = ({ label, action, parameters: [name] }: GraphEdge) => {
    calls.length = 0;
    const id = name === "first" ? 1 : 2;
    if (action === "downInside") pointer("pointerdown", inside, id);
    else if (action === "downHidden") pointer("pointerdown", hidden, id);
    else if (action === "downOutside") {
      const target = box(`pressed by ${stringIn(name, "the click outside replay")}`);
      pressed.set(id, target);
      pointer("pointerdown", target, id);
    } else if (action === "targetLeaves") pressed.get(id)?.remove();
    else if (action === "upInside") pointer("pointerup", inside, id);
    else if (action === "upOutside") pointer("pointerup", outside, id);
    else if (action === "upStopped") pointer("pointerup", stopper, id);
    else if (action === "cancel") pointer("pointercancel", outside, id);
    else throw new Error(`the page takes no step ${label}.`);
    return { calls: [...calls], pointer: `pointer ${id}` };
  };
  return take;
}

function disagreementsAfter(start: string, from: string, edge: GraphEdge): string[] {
  const take = modelledPage();
  for (const step of pathBetween(clickOutside, start, from)) take(step);
  const first = upOutsideFrom(edge.to, "first");
  const second = upOutsideFrom(first.to, "second");
  const wrong = [edge, first, second].flatMap((step) => {
    const { calls, pointer: own } = take(step);
    const called = booleanIn(varsOf(clickOutside, step.to).called, "the click outside replay");
    if (calls.join() === (called ? own : "")) return [];
    const at = keyOf(varsOf(clickOutside, from));
    return [`from ${at}, ${edge.label}, at ${step.label}: ${calls.join()}`];
  });
  unmount();
  return wrong;
}

test(
  "every step the click outside model takes, and each pointer's next pointerup outside after it, calls the handler exactly when the model says, once, with the pointer that ended",
  { tags: ["rule:restated-model-click-outside-tied"] },
  () => {
    const [start] = clickOutside.initial;
    if (start === undefined) throw new Error("the model has no initial state.");
    const wrong: string[] = [];
    let taken = 0;
    for (const from of clickOutside.states.keys()) {
      for (const edge of clickOutside.out.get(from) ?? []) {
        wrong.push(...disagreementsAfter(start.id, from, edge));
        taken += 1;
      }
    }
    expect(wrong).toEqual([]);
    expect(taken).toBe([...clickOutside.out.values()].flat().length);
  },
);
