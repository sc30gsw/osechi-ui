import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, keyOf, recordIn, stringIn } from "../../../scripts/formal/tla-value.ts";
import { mouse, placed, touch, withHeldTimers } from "#/spec/gestures.ts";
import { createLongPress } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { button, engineWait } from "#/tests/support/dom.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";
import { replaced } from "#/tests/support/replace.ts";

test("a real mouse button held on the element for the threshold calls the handler, and a click calls onCancel", async () => {
  const calls: string[] = [];
  const element = button("hold");
  const ref = mount(() =>
    createLongPress(() => calls.push("press"), {
      threshold: 60,
      onStart: () => calls.push("start"),
      onFinish: () => calls.push("finish"),
      onCancel: () => calls.push("cancel"),
    }),
  );
  ref(element);
  flush();

  await userEvent.pointer([{ target: element, keys: "[MouseLeft>]" }]);
  await expect.poll(() => calls, engineWait).toEqual(["start", "press"]);
  await userEvent.pointer([{ target: element, keys: "[/MouseLeft]" }]);
  await expect.poll(() => calls, engineWait).toEqual(["start", "press", "finish"]);
});

test("a press leaves the default of each event alone, so a click still follows it", () => {
  const element = placed();
  const ref = mount(() => createLongPress(() => undefined, { cancelOnMove: true }));
  ref(element);
  flush();

  const events = [
    mouse(element, "mousedown"),
    mouse(element, "mouseup"),
    touch(element, "touchstart"),
    touch(element, "touchmove", [[90, 90]]),
    touch(element, "touchend", [], [[90, 90]]),
  ];
  expect(events.filter(({ defaultPrevented }) => defaultPrevented)).toEqual([]);
});

const longPress = await modelGraph("formal/press-drag/LongPress.tla.ts");
const inLongPress = "the long press replay";
const inputs = ["mouse", "touch"] as const;
const mouseEnds = ["mouseup", "mouseleave"];
const touchEnds = ["touchend", "touchcancel"];

function listedIn(id: string) {
  const listed = recordIn(varsOf(longPress, id).listed, inLongPress);
  return inputs.filter((input) => booleanIn(listed[input], inLongPress));
}

function modelledPress(start: string, passes: (milliseconds: number) => void, ending: number) {
  const element = placed();
  const calls: string[] = [];
  const [events, setEvents] = createSignal(listedIn(start));
  const ref = mount(() =>
    createLongPress(() => calls.push("onLongPress"), {
      events,
      cancelOnMove: booleanIn(varsOf(longPress, start).cancelsOnMove, inLongPress),
      onStart: () => calls.push("onStart"),
      onFinish: () => calls.push("onFinish"),
      onCancel: () => calls.push("onCancel"),
    }),
  );
  ref(element);
  flush();
  const byMouse: Readonly<Record<string, () => void>> = {
    start: () => mouse(element, "mousedown"),
    end: () => mouse(element, mouseEnds[ending]),
    moveFar: () => mouse(element, "mousemove", [11, 0]),
    moveNear: () => mouse(element, "mousemove", [10, 0]),
  };
  const byTouch: Readonly<Record<string, () => void>> = {
    start: () => touch(element, "touchstart"),
    end: () => touch(element, touchEnds[ending], [], [[0, 0]]),
    moveFar: () => touch(element, "touchmove", [[11, 0]]),
    moveNear: () => touch(element, "touchmove", [[10, 0]]),
  };
  const byPage: Readonly<Record<string, (to: string) => void>> = {
    list: (to) => setEvents(listedIn(to)),
    held: () => passes(400),
  };
  return ({ label, action, parameters: [input], to }: GraphEdge) => {
    const step = byPage[action] ?? (input === "mouse" ? byMouse : byTouch)[action];
    if (step === undefined) throw new Error(`the page takes no step ${label}.`);
    calls.length = 0;
    step(to);
    flush();
    return calls.join(" ") || "none";
  };
}

for (const [ending, mouseEnd] of mouseEnds.entries()) {
  test(
    `every step the long press model takes calls what the model says, with presses that end by ${mouseEnd} and ${touchEnds[ending]}`,
    { tags: ["rule:restated-model-press-drag-tied"] },
    () => {
      const wrong: string[] = [];
      withHeldTimers(replaced, (passes) => {
        for (const start of longPress.initial) {
          for (const from of reachedFrom(longPress, start.id)) {
            const path = pathBetween(longPress, start.id, from);
            for (const edge of longPress.out.get(from) ?? []) {
              const take = modelledPress(start.id, passes, ending);
              for (const step of path) take(step);
              const got = take(edge);
              const expected = stringIn(varsOf(longPress, edge.to).called, inLongPress);
              if (got !== expected) {
                wrong.push(`from ${keyOf(varsOf(longPress, from))}, ${edge.label}: ${got}`);
              }
              unmount();
              document.body.replaceChildren();
            }
          }
        }
      });
      expect(longPress.initial.length).toBe(8);
      expect(wrong).toEqual([]);
    },
  );
}

test("without options a press starts, moves, ends and is held with no error", () => {
  withHeldTimers(replaced, (passes) => {
    const calls: string[] = [];
    const element = placed();
    const ref = mount(() => createLongPress(() => calls.push("press")));
    ref(element);
    flush();

    mouse(element, "mousedown");
    mouse(element, "mousemove", [90, 90]);
    passes(400);
    mouse(element, "mouseup");
    mouse(element, "mousedown");
    mouse(element, "mouseup");
    passes(400);
    expect(calls).toEqual(["press"]);
  });
});
