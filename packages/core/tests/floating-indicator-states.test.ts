import { expect, test } from "vite-plus/test";
import { callAfter, indicatorAfter, settledBy, stillAt } from "#/src/floating-indicator-states.ts";

const place = { top: 0, left: 0, width: 10, height: 10 };
const sliding = { place, sliding: true };

test("the end of a slide settles that slide and not a later one", () => {
  const later = { place, sliding: true };
  expect(settledBy(sliding, sliding)).toEqual(stillAt(place));
  expect(settledBy(later, sliding)).toBe(later);
});

test("a slide tells its start once, and its end unless its target is gone", () => {
  expect(callAfter(stillAt(place), sliding)).toBe("start");
  expect(callAfter(sliding, sliding)).toBeUndefined();
  expect(callAfter(sliding, stillAt(place))).toBe("end");
  expect(callAfter(sliding, stillAt(undefined))).toBeUndefined();
  expect(callAfter(stillAt(place), stillAt(place))).toBeUndefined();
});

test("a target that only moved down slides for a new order and jumps for a new box", () => {
  const lower = { ...place, top: 40 };
  expect(indicatorAfter(stillAt(place), "order", lower, false)).toEqual({
    place: lower,
    sliding: true,
  });
  expect(indicatorAfter(stillAt(place), "box", lower, false)).toEqual(stillAt(lower));
});

test("a target that moved and grew taller jumps for a new order", () => {
  const taller = { ...place, left: 40, height: 20 };
  expect(indicatorAfter(stillAt(place), "order", taller, false)).toEqual(stillAt(taller));
});

test("another target at the same place starts a slide", () => {
  expect(indicatorAfter(stillAt(place), "target", { ...place }, false)).toEqual(sliding);
});
