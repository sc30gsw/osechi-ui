import { expect, test } from "vite-plus/test";
import { lowerFirst } from "#/src/index.ts";

test("lowerFirst changes the first letter alone, one of two code units too", () => {
  expect(lowerFirst("Some Text")).toBe("some Text");
  expect(lowerFirst("𐐀A")).toBe("𐐨A");
  expect(lowerFirst("")).toBe("");
  expect(lowerFirst(5 as unknown as string)).toBe("");
});
