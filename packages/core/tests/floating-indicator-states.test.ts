import { expect, test } from "vite-plus/test";
import { callAfter, settledBy, stillAt } from "#/src/floating-indicator-states.ts";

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
