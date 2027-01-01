import { expect, test } from "vite-plus/test";
import { isScale, pixelsInRem } from "#/src/scale.ts";

test("a theme's scale is a finite number over zero", () => {
  expect([0.5, 2].map(isScale)).toEqual([true, true]);
  expect(
    [0, -1, Number.NaN, Number.POSITIVE_INFINITY, "2", null, undefined].filter(isScale),
  ).toEqual([]);
});

test.each([
  ["16px", "calc(1rem * var(--osechi-scale))"],
  [" 16px ", "calc(1rem * var(--osechi-scale))"],
  ["", ""],
  ["1px2", "1px2"],
  ["50%", "50%"],
])("%j in rem is %j", (written, expected) => {
  expect(pixelsInRem(written)).toBe(expected);
});
