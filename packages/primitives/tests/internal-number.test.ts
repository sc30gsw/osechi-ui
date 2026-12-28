import { expect, test } from "vite-plus/test";
import { clamped } from "#/src/internal-number.ts";

test("clamped keeps a number between two others", () => {
  expect([clamped(-1, 0, 1), clamped(0.5, 0, 1), clamped(2, 0, 1)]).toEqual([0, 0.5, 1]);
});
