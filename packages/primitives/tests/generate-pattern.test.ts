import { expect, test } from "vite-plus/test";
import { generatePattern } from "#/src/index.ts";

test("generatePattern groups each slot in full and none in full-inexact", () => {
  const options = { mask: "(9)?9" };
  expect([generatePattern("full", options), generatePattern("full-inexact", options)]).toEqual([
    "\\(([0-9])\\)([0-9])?",
    "\\([0-9]\\)(?:[0-9])?",
  ]);
});
