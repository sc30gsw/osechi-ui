import { expect, test } from "vite-plus/test";
import { endAfter, endNear, pairAfter, type SliderPair } from "#/src/slider-pair.ts";
import { pairWithin, rulerOf } from "#/src/slider-values.ts";

const ruler = rulerOf({ min: 0, max: 100, step: 1 });
const pushes = { minRange: 10, maxRange: 30, pushOnOverlap: true };
const stops = { ...pushes, pushOnOverlap: false };

test.each<[string, SliderPair, 0 | 1, number, SliderPair, SliderPair]>([
  ["within its limits", [40, 60], 0, 45, [45, 60], [45, 60]],
  ["the lower thumb past the upper one", [40, 60], 0, 70, [70, 80], [50, 60]],
  ["the upper thumb past the lower one", [40, 60], 1, 20, [10, 20], [40, 50]],
  ["the lower thumb too far away", [40, 60], 0, 10, [10, 40], [30, 60]],
  ["the upper thumb too far away", [40, 60], 1, 90, [60, 90], [40, 70]],
  ["the lower thumb to the end", [40, 60], 0, 100, [90, 100], [50, 60]],
  ["the upper thumb to the start", [40, 60], 1, 0, [0, 10], [40, 50]],
])("%s: %j, thumb %d to %d", (_, pair, end, to, pushed, stopped) => {
  expect(pairAfter(pair, end, to, ruler, pushes)).toEqual(pushed);
  expect(pairAfter(pair, end, to, ruler, stops)).toEqual(stopped);
});

test("two values outside their limits come nearer to them, and go no further from them", () => {
  expect(pairAfter([0, 100], 0, 1, ruler, stops)).toEqual([1, 100]);
  expect(pairAfter([20, 100], 0, 10, ruler, stops)).toEqual([20, 100]);
  expect(pairAfter([50, 55], 0, 49, ruler, stops)).toEqual([49, 55]);
  expect(pairAfter([50, 55], 0, 51, ruler, stops)).toEqual([50, 55]);
  expect(pairAfter([50, 55], 1, 56, ruler, stops)).toEqual([50, 56]);
});

test("a distance with decimals adds no error of its own", () => {
  const fine = rulerOf({ min: 0, max: 1, step: 0.1 });
  const limits = { minRange: 0.1, maxRange: Infinity, pushOnOverlap: true };
  expect(pairAfter([0.1, 0.2], 0, 0.2, fine, limits)).toEqual([0.2, 0.3]);
});

const marked = rulerOf({
  min: 0,
  max: 100,
  step: 1,
  restrictToMarks: true,
  marks: [{ value: 10 }, { value: 40 }, { value: 80 }],
});

test.each<[string, SliderPair, 0 | 1, number, SliderPair, SliderPair]>([
  ["onto the mark of the other", [10, 40], 0, 40, [40, 80], [10, 40]],
  ["over the other", [10, 40], 0, 80, [40, 80], [10, 40]],
  ["down over the other", [40, 80], 1, 10, [10, 40], [40, 80]],
  ["to a free mark", [10, 80], 1, 40, [10, 40], [10, 40]],
])("between marks, a thumb %s: %j, thumb %d to %d", (_, pair, end, to, pushed, stopped) => {
  expect(pairAfter(pair, end, to, marked, pushes)).toEqual(pushed);
  expect(pairAfter(pair, end, to, marked, stops)).toEqual(stopped);
});

test("Home and End go to the limit that the other thumb sets", () => {
  expect(endAfter([20, 60], 0, "last", ruler, 10)).toBe(50);
  expect(endAfter([20, 60], 1, "first", ruler, 10)).toBe(30);
  expect(endAfter([20, 60], 0, "first", ruler, 10)).toBe(0);
  expect(endAfter([20, 60], 1, "last", ruler, 10)).toBe(100);
  expect(endAfter([10, 80], 0, "last", marked, 10)).toBe(40);
  expect(endAfter([10, 80], 1, "first", marked, 10)).toBe(40);
});

test("a press takes the nearest thumb, the lower one half way, and the one on its side where both share a value", () => {
  const nearest = (pair: SliderPair, at: number) =>
    endNear(pair, { at, pointed: at, origin: undefined });
  expect([30, 40, 41].map((at) => nearest([20, 60], at))).toEqual([0, 0, 1]);
  expect([10, 20, 30].map((at) => nearest([20, 20], at))).toEqual([0, undefined, 1]);
});

test("between marks the pointer, and not the mark it goes to, says which thumb is nearest", () => {
  expect(endNear([0, 30], { at: 10, pointed: 19, origin: undefined })).toBe(1);
  expect(endNear([30, 30], { at: 20, pointed: 33, origin: undefined })).toBe(0);
});

test.each<[number, number, 0 | 1 | undefined]>([
  [48, 48, undefined],
  [48, 49, undefined],
  [48, 51, 1],
  [48, 47, 0],
  [52, 51, undefined],
  [52, 49, 0],
  [52, 53, 1],
])(
  "a thumb pressed at %d and dragged to %d leaves the value 50 that both share by the way it goes",
  (origin, at, end) => {
    expect(endNear([50, 50], { at, pointed: at, origin })).toBe(end);
  },
);

test("a thumb outside the domain stays until it is moved or pushed, and none goes out of it", () => {
  const narrow = rulerOf({ min: 0, max: 100, step: 1, domain: [20, 80] });
  const near = { ...pushes, maxRange: Infinity };
  expect(pairAfter([30, 90], 0, 31, narrow, near)).toEqual([31, 90]);
  expect(pairAfter([10, 25], 0, 20, narrow, { ...near, pushOnOverlap: false })).toEqual([10, 25]);
});

test("a pair from outside is put in order and within the ends", () => {
  expect(pairWithin([120, -5], { from: 0, to: 100 })).toEqual([0, 100]);
});
