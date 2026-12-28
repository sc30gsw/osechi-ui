import { expect, test } from "vite-plus/test";
import { dragAfter, type DragRules, type DragSignal } from "#/src/internal-drag-decisions.ts";

const rules: DragRules = {
  axis: undefined,
  axisThreshold: 1,
  filterTaps: false,
  tapThreshold: 3,
  threshold: 0,
};

function after(signals: readonly DragSignal[], given = rules) {
  return signals.reduce<ReturnType<typeof dragAfter>>(
    ({ gesture }, signal) => dragAfter(gesture, signal, given),
    { gesture: undefined, report: undefined },
  );
}

function signal(type: DragSignal["type"], x: number, time: number): DragSignal {
  return { type, pointer: 1, at: [x, 0], time };
}

test("dragAfter gives no gesture and no report for a pointer that did not go down", () => {
  for (const type of ["move", "up", "cancel"] as const) {
    expect(after([signal(type, 5, 0)])).toEqual({ gesture: undefined, report: undefined });
  }
});

test("dragAfter keeps the speed of the last move for 100 milliseconds of rest, and not for longer", () => {
  const moved = [signal("down", 0, 0), signal("move", 30, 10)];

  expect(after([...moved, signal("up", 30, 110)]).report?.velocity).toEqual([3, 0]);
  expect(after([...moved, signal("up", 30, 111)]).report?.velocity).toEqual([0, 0]);
});

test("dragAfter changes no gesture it is given", () => {
  const { gesture } = after([signal("down", 0, 0)], { ...rules, axis: "lock" });
  const before = structuredClone(gesture);

  dragAfter(gesture, signal("move", 30, 10), { ...rules, axis: "lock" });
  expect(gesture).toEqual(before);
});
