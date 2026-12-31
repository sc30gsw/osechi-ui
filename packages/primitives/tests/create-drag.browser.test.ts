import { createEffect, createMemo, createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  keyOf,
  numberIn,
  recordIn,
  stringIn,
} from "../../../scripts/formal/tla-value.ts";
import { branch } from "#/spec/branch.ts";
import { editedTextIn, nextReportedError, placed, pointerAt } from "#/spec/gestures.ts";
import { createDrag, type DragState } from "#/src/index.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { box, engineWait } from "#/tests/support/dom.ts";
import { modelGraph, pathBetween, reachedFrom, varsOf } from "#/tests/support/model-graph.ts";

test("a real pointer that drags the element to another place is followed there and selects no text on the way", async () => {
  const states: DragState[] = [];
  const element = box("some text to select");
  const away = box("more text further down the page");
  const { ref, active } = mount(() => createDrag<HTMLElement>((state) => states.push(state)));
  ref(element);
  flush();

  await userEvent.dragAndDrop(element, away);
  await expect.poll(() => states.at(-1)?.last, engineWait).toBe(true);
  const last = states.at(-1);
  expect(states[0]).toMatchObject({ first: true, movement: [0, 0] });
  expect(last?.movement[1]).toBeGreaterThan(0);
  expect(last?.movement).toEqual(
    [0, 1].map((axis) => (last?.xy[axis] ?? 0) - (last?.initial[axis] ?? 0)),
  );
  expect([active(), String(document.getSelection())]).toEqual([false, ""]);
});

test("a real pointer that presses text the user edits inside the element puts the caret there", async () => {
  const element = placed({ width: "300px" });
  const edited = editedTextIn(element);
  const { ref } = mount(() => createDrag<HTMLElement>(() => undefined));
  ref(element);
  flush();

  await userEvent.click(element.querySelector("[contenteditable]") ?? element, {
    position: { x: 40, y: 5 },
  });
  expect(document.getSelection()?.anchorNode).toBe(edited);
  expect(document.getSelection()?.anchorOffset).toBeGreaterThan(0);
});

test("an element that leaves the page as its drag ends hears no end", () => {
  const states: DragState[] = [];
  const element = placed();
  const onPage: { leave?: () => void } = {};
  const { ref } = mount(() => {
    const drag = createDrag<HTMLElement>((state) => states.push(state));
    createEffect(drag.active, (isActive, wasActive) => {
      if (wasActive && !isActive) onPage.leave?.();
    });
    return drag;
  });
  onPage.leave = branch(() => ref(element));
  flush();

  pointerAt(element, "pointerdown", [0, 0]);
  pointerAt(document, "pointermove", [5, 0]);
  const heard = states.length;
  pointerAt(document, "pointerup", [5, 0]);
  expect(heard).toBeGreaterThan(0);
  expect(states).toHaveLength(heard);
});

test("an option whose load fails during a drag ends the drag, and its error reaches the page", async () => {
  const failed = new Error("the threshold did not load");
  const load = Promise.withResolvers<number>();
  const [asked, setAsked] = createSignal(false);
  const states: DragState[] = [];
  const element = placed();
  const { ref, active } = mount(() => {
    const threshold = createMemo(() => (asked() ? load.promise : 0));
    return createDrag<HTMLElement>((state) => states.push(state), { threshold });
  });
  ref(element);
  flush();
  pointerAt(element, "pointerdown", [0, 0]);
  setAsked(true);
  flush();
  load.reject(failed);
  await Promise.allSettled([load.promise]);
  flush();
  const reported = nextReportedError();

  pointerAt(document, "pointermove", [5, 0]);

  expect(await reported).toMatchObject({ cause: failed });
  expect([states.length, active()]).toEqual([1, false]);
});

const drag = await modelGraph("formal/press-drag/Drag.tla.ts");
const inDrag = "the drag replay";

function pointOf({ parameters: [x, y] }: GraphEdge): [number, number] {
  return [Number(x), Number(y)];
}

function modelledDrag(start: string) {
  const { axis, threshold, filterTaps } = varsOf(drag, start);
  const element = placed();
  const states: DragState[] = [];
  const [enabled, setEnabled] = createSignal(true);
  const { ref, active } = mount(() =>
    createDrag<HTMLElement>((state) => states.push(state), {
      axis: axis === "x" || axis === "lock" ? axis : undefined,
      threshold: numberIn(threshold, inDrag),
      filterTaps: booleanIn(filterTaps, inDrag),
      axisThreshold: 1,
      tapThreshold: 2,
      enabled,
    }),
  );
  ref(element);
  flush();
  const down = (init: PointerEventInit = {}) => pointerAt(element, "pointerdown", [0, 0], init);
  down();
  pointerAt(document, "pointermove", [9, 9]);
  const [{ cancel }] = states;
  const steps: Readonly<Record<string, (edge: GraphEdge) => void>> = {
    press: () => down(),
    pressDisabled: () => {
      setEnabled(false);
      flush();
      down();
      setEnabled(true);
    },
    otherPointer: () => {
      down({ button: 2 });
      down({ pointerId: 2 });
      for (const type of ["pointermove", "pointerup", "pointercancel"]) {
        pointerAt(document, type, [3, 3], { pointerId: 2 });
      }
    },
    move: (edge) => pointerAt(document, "pointermove", pointOf(edge)),
    up: (edge) => pointerAt(document, "pointerup", pointOf(edge)),
    browserCancels: () => pointerAt(document, "pointercancel", [-50, -50]),
    pageCancels: () => cancel(),
  };
  return {
    reset: () => {
      cancel();
      flush();
    },
    take: (edge: GraphEdge) => {
      const step = steps[edge.action];
      if (step === undefined) throw new Error(`the page takes no step ${edge.label}.`);
      states.length = 0;
      step(edge);
      flush();
    },
    got: () => ({
      active: active(),
      calls: states.map(({ first, last, active: going, tap, canceled, movement }) => ({
        first,
        last,
        active: going,
        tap,
        canceled,
        movement: [...movement],
      })),
    }),
  };
}

function expectedIn(id: string) {
  const { phase, called } = varsOf(drag, id);
  const { told, ...call } = recordIn(called, inDrag);
  const { first, last, active, tap, canceled, movement } = call;
  return {
    active: stringIn(phase, inDrag) === "dragging",
    calls: told === true ? [{ first, last, active, tap, canceled, movement }] : [],
  };
}

test("the drag model starts from each axis with a threshold or none and with taps or none", () => {
  expect(drag.initial.length).toBe(12);
});

for (const start of drag.initial) {
  const setup = keyOf({
    axis: start.vars.axis,
    threshold: start.vars.threshold,
    filterTaps: start.vars.filterTaps,
  });
  test(
    `every step the drag model takes calls the handler as the model says, with ${setup}`,
    { tags: ["rule:restated-model-press-drag-tied"] },
    () => {
      const wrong: string[] = [];
      const page = modelledDrag(start.id);
      for (const from of reachedFrom(drag, start.id)) {
        const path = pathBetween(drag, start.id, from);
        for (const edge of drag.out.get(from) ?? []) {
          page.reset();
          for (const step of [...path, edge]) page.take(step);
          const got = JSON.stringify(page.got());
          if (got !== JSON.stringify(expectedIn(edge.to))) {
            wrong.push(`from ${keyOf(varsOf(drag, from))}, ${edge.label}: ${got}`);
          }
        }
      }
      expect(wrong).toEqual([]);
    },
  );
}

test("a gesture that an effect cancels as the pointer moves is not told that move", () => {
  const states: DragState[] = [];
  const element = placed();
  const [stopped, setStopped] = createSignal(false);
  const { ref, active } = mount(() => {
    createEffect(stopped, (isStopped) => {
      if (isStopped) states[0]?.cancel();
    });
    return createDrag<HTMLElement>((state) => states.push(state));
  });
  ref(element);
  flush();
  pointerAt(element, "pointerdown", [0, 0]);
  setStopped(true);

  pointerAt(document, "pointermove", [5, 0]);
  flush();
  expect([states.length, active()]).toEqual([1, false]);
});
