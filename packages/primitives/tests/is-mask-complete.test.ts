import { expect, test } from "vite-plus/test";
import { isMaskComplete } from "#/src/index.ts";

test("isMaskComplete waits for every slot but the optional ones", () => {
  const options = { mask: "99-?99" };
  expect(["12-", "12-3", "12-34"].map((text) => isMaskComplete(text, options))).toEqual([
    true,
    true,
    true,
  ]);
  expect(["", "1", "1_-"].map((text) => isMaskComplete(text, options))).toEqual([
    false,
    false,
    false,
  ]);
});

test("isMaskComplete does not count an empty slot whose token takes an empty text too", () => {
  const options = { mask: "9-9", tokens: { 9: /.*/ } };
  expect(["", "a-", "a-b"].map((text) => isMaskComplete(text, options))).toEqual([
    false,
    false,
    true,
  ]);
});
