import { expect, test } from "vite-plus/test";
import { clamp, lowerFirst, randomId, range, shallowEqual, upperFirst } from "#/src/index.ts";

test("clamp keeps a number between its bounds, either of which can be left out", () => {
  expect([clamp(10, 0, 5), clamp(-10, 0, 5), clamp(3, 0, 5)]).toEqual([5, 0, 3]);
  expect([clamp(10, 0, undefined), clamp(-10, 0)]).toEqual([10, 0]);
  expect([clamp(-10, undefined, 5), clamp(10, undefined, 5), clamp(10)]).toEqual([-10, 5, 10]);
  expect(clamp(3, 9, 5)).toBe(5);
});

test("range counts up or down one at a time and holds both ends", () => {
  expect(range(0, 3)).toEqual([0, 1, 2, 3]);
  expect(range(3, -1)).toEqual([3, 2, 1, 0, -1]);
  expect(range(2, 2)).toEqual([2]);
});

test("randomId starts with its prefix and differs at each call", () => {
  const ids = Array.from({ length: 100 }, () => randomId());
  expect(new Set(ids).size).toBe(100);
  expect(ids.every((id) => /^osechi-[\da-z]+$/.test(id))).toBe(true);
  expect(randomId("row-")).toMatch(/^row-[\da-z]+$/);
});

test("upperFirst and lowerFirst change the first letter alone, one of two code units too", () => {
  expect([upperFirst("some Text"), lowerFirst("Some Text")]).toEqual(["Some Text", "some Text"]);
  expect([upperFirst("𐐨a"), lowerFirst("𐐀A")]).toEqual(["𐐀a", "𐐨A"]);
  expect([upperFirst(""), lowerFirst("")]).toEqual(["", ""]);
  const notText = 5 as unknown as string;
  expect([upperFirst(notText), lowerFirst(notText)]).toEqual(["", ""]);
});

test("shallowEqual compares the keys and values of one level", () => {
  const same = { deep: true };
  expect(shallowEqual({ a: 1, b: same }, { b: same, a: 1 })).toBe(true);
  expect(shallowEqual({ a: { deep: true } }, { a: { deep: true } })).toBe(false);
  expect(shallowEqual([1, 2], [1, 2])).toBe(true);
  expect(shallowEqual([1, 2], [2, 1])).toBe(false);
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
});
