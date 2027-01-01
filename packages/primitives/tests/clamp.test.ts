import { expect, test } from "vite-plus/test";
import { clamp } from "#/src/index.ts";

test("clamp keeps a number between its bounds, either of which can be left out", () => {
  expect([clamp(10, 0, 5), clamp(-10, 0, 5), clamp(3, 0, 5)]).toEqual([5, 0, 3]);
  expect([clamp(10, 0, undefined), clamp(-10, 0)]).toEqual([10, 0]);
  expect([clamp(-10, undefined, 5), clamp(10, undefined, 5), clamp(10)]).toEqual([-10, 5, 10]);
  expect(clamp(3, 9, 5)).toBe(5);
});
