import { expect, test } from "vite-plus/test";
import { shallowEqual } from "#/src/index.ts";

test("shallowEqual compares the keys and values of one level", () => {
  const same = { deep: true };
  expect(shallowEqual({ a: 1, b: same }, { b: same, a: 1 })).toBe(true);
  expect(shallowEqual({ a: { deep: true } }, { a: { deep: true } })).toBe(false);
  expect(shallowEqual([1, 2], [1, 2])).toBe(true);
  expect(shallowEqual([1, 2], [2, 1])).toBe(false);
  expect(shallowEqual({ a: 1, b: 2 }, { a: 1, b: 3 })).toBe(false);
  expect(shallowEqual({ a: undefined }, { b: undefined })).toBe(false);
  expect(shallowEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
  expect(shallowEqual({ a: Number.NaN }, { a: Number.NaN })).toBe(true);
});

test("shallowEqual takes values that are no objects", () => {
  expect(shallowEqual(Number.NaN, Number.NaN)).toBe(true);
  expect(shallowEqual("a", "a")).toBe(true);
  expect(shallowEqual(null, {})).toBe(false);
  expect(shallowEqual(undefined, null)).toBe(false);
  expect(shallowEqual(1, 2)).toBe(false);
  expect(shallowEqual(1, Number.NaN)).toBe(false);
  expect(shallowEqual(Number.NaN, 1)).toBe(false);
});
