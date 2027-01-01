import { expect, test } from "vite-plus/test";
import { range } from "#/src/index.ts";

test("range counts up or down one at a time and holds both ends", () => {
  expect(range(0, 3)).toEqual([0, 1, 2, 3]);
  expect(range(3, -1)).toEqual([3, 2, 1, 0, -1]);
  expect(range(2, 2)).toEqual([2]);
});
