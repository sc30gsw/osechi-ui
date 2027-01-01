import { expect, test } from "vite-plus/test";
import { rulerOf, valueAfter, valueAt } from "#/src/slider-values.ts";

const marksAt = (...values: readonly number[]) => values.map((value) => ({ value }));

const up = { by: "step", toward: 1 } as const;
const down = { by: "step", toward: -1 } as const;

test("a share of the track counts from where the scale starts", () => {
  const ruler = rulerOf({ min: 20, max: 40, step: 1 });
  expect([0, 0.5, 1].map((share) => valueAt(share, ruler))).toEqual([20, 30, 40]);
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
