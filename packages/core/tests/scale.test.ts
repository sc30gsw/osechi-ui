import { expect, test } from "vite-plus/test";
import { isScale } from "#/src/scale.ts";

test("a theme's scale is a finite number over zero", () => {
  expect([0.5, 2].map(isScale)).toEqual([true, true]);
  expect(
    [0, -1, Number.NaN, Number.POSITIVE_INFINITY, "2", null, undefined].filter(isScale),
  ).toEqual([]);
});
