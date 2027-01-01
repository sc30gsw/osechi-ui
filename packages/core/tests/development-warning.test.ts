import { expect, test } from "vite-plus/test";
import { shown } from "#/src/development-warning.ts";

test.each([
  [{ size: 5n }, '{"size":"5n"}'],
  ["md", '"md"'],
  [undefined, "undefined"],
])("a warning shows %o as %s", (given, text) => {
  expect(shown(given)).toBe(text);
});
