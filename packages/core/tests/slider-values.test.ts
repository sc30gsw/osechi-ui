import { expect, test } from "vite-plus/test";
import { canMove, moveOf, percentOf, rulerOf, valueAfter, valueAt } from "#/src/slider-values.ts";

const marksAt = (...values: readonly number[]) => values.map((value) => ({ value }));

const up = { by: "step", toward: 1 } as const;
const down = { by: "step", toward: -1 } as const;

test("a share of the track counts from where the scale starts", () => {
  const ruler = rulerOf({ min: 20, max: 40, step: 1 });
  expect([0, 0.5, 1].map((share) => valueAt(share, ruler))).toEqual([20, 30, 40]);
});

test("a value goes to the nearest step, and no further than the slider reaches on a track that is longer", () => {
  const ruler = rulerOf({ min: 20, max: 80, domain: [0, 100], step: 5 });
  expect([0, 0.52, 0.53, 1].map((share) => valueAt(share, ruler))).toEqual([20, 50, 55, 80]);
});

test.for([
  ["the step", { step: 0.25 }, 2],
  ["the large step", { step: 1, largeStep: 2.5 }, 1],
  ["the least value", { step: 1, min: 0.125 }, 3],
  ["a step written with an exponent", { step: 1.5e-7 }, 8],
  ["a step of more decimals than can be written", { step: 1e-200 }, 100],
  ["whole numbers, one written with an exponent", { step: 1, max: 1e21 }, 0],
  ["a precision of its own", { step: 0.25, precision: 1 }, 1],
] as const)("a value has the decimals of %s", ([, given, decimals]) => {
  expect(rulerOf({ min: 0, max: 10, ...given }).decimals).toBe(decimals);
});

test("a value is a share of the track, and on a track of no length at its start", () => {
  const ruler = rulerOf({ min: 20, max: 40, step: 1 });
  expect([10, 20, 35, 50].map((value) => percentOf(value, ruler))).toEqual([0, 0, 75, 100]);
  expect(percentOf(20, rulerOf({ min: 20, max: 20, step: 1 }))).toBe(0);
});

test("a slider that only reaches its marks moves while it has one in reach", () => {
  const ruler = (...values: readonly number[]) =>
    rulerOf({ min: 0, max: 100, step: 1, restrictToMarks: true, marks: marksAt(...values) });
  expect(canMove(rulerOf({ min: 0, max: 100, step: 1 }))).toBe(true);
  expect(canMove(ruler(20))).toBe(true);
  expect(canMove(ruler(200))).toBe(false);
});

test("an arrow key held with Alt, Control or Meta is a shortcut, and moves nothing", () => {
  const moveWith = (held: Partial<KeyboardEvent>) =>
    moveOf({ key: "ArrowUp", ...held } as KeyboardEvent, false);
  expect(moveWith({})).toEqual(up);
  for (const held of ["altKey", "ctrlKey", "metaKey"] as const) {
    expect(moveWith({ [held]: true }), held).toBeUndefined();
  }
});

test("a value at an end of the slider stays there when precision has no place for its decimals", () => {
  const ruler = rulerOf({ min: 0.5, max: 3.4, step: 1, precision: 0 });
  expect(valueAt(0, ruler)).toBe(0.5);
  expect(valueAt(1, ruler)).toBe(3.4);
  expect(valueAfter(3.4, down, ruler)).toBe(2);
});

test("a key goes from mark to mark, the ones at the ends of the slider too, and not to one outside them", () => {
  const ruler = rulerOf({
    min: 0,
    max: 100,
    step: 1,
    restrictToMarks: true,
    marks: marksAt(100, 20, -10, 0, 60, 110),
  });
  const walk = (from: number, move: typeof up | typeof down) =>
    [1, 2, 3, 4].reduce<(number | undefined)[]>(
      (reached) => [...reached, valueAfter(reached.at(-1) ?? from, move, ruler)],
      [],
    );
  expect(walk(0, up)).toEqual([20, 60, 100, 100]);
  expect(walk(100, down)).toEqual([60, 20, 0, 0]);
  expect(valueAfter(30, up, ruler)).toBe(60);
  expect(valueAfter(30, down, ruler)).toBe(20);
  expect(valueAfter(30, "first", ruler)).toBe(0);
  expect(valueAfter(30, "last", ruler)).toBe(100);
});

test("a press goes to the nearest mark", () => {
  const ruler = rulerOf({
    min: 0,
    max: 100,
    step: 1,
    restrictToMarks: true,
    marks: marksAt(10, 50, 90),
  });
  expect([0.25, 0.35, 0.65, 0.75].map((share) => valueAt(share, ruler))).toEqual([10, 50, 50, 90]);
});
