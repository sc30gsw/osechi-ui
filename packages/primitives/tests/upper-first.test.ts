import { expect, test } from "vite-plus/test";
import { upperFirst } from "#/src/index.ts";

test("upperFirst changes the first letter alone, one of two code units too", () => {
  expect(upperFirst("some Text")).toBe("Some Text");
  expect(upperFirst("𐐨a")).toBe("𐐀a");
  expect(upperFirst("")).toBe("");
  expect(upperFirst(5 as unknown as string)).toBe("");
});
