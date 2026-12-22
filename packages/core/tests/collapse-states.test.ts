import { expect, test } from "vite-plus/test";
import { atRest, isSettledBy, motionAfter } from "#/src/collapse-states.ts";

test("the first value is at rest, a change moves, and the same value again is no change", () => {
  const first = motionAfter(undefined, false);
  expect(first).toEqual({ expanded: false, moving: false });
  const change = motionAfter(first, true);
  expect(change).toEqual({ expanded: true, moving: true });
  expect(motionAfter(change, true)).toBe(change);
  expect(motionAfter(atRest(change), true)).toEqual({ expanded: true, moving: false });
});

test("a change is settled by its own direction alone, and once", () => {
  const change = motionAfter(motionAfter(undefined, false), true);
  expect(isSettledBy(change, true)).toBe(true);
  expect(isSettledBy(change, false)).toBe(false);
  expect(isSettledBy(atRest(change), true)).toBe(false);
});

test("a Collapse whose caller leaves expanded out starts at rest", () => {
  const first = motionAfter(undefined, undefined as unknown as boolean);
  expect(first).toEqual({ expanded: undefined, moving: false });
});
