import { expect, test } from "vite-plus/test";
import { randomId } from "#/src/index.ts";

test("randomId starts with its prefix and differs at each call", () => {
  const ids = Array.from({ length: 100 }, () => randomId());
  expect(new Set(ids).size).toBe(100);
  expect(ids.every((id) => /^osechi-[\da-z]+$/.test(id))).toBe(true);
  expect(randomId("row-")).toMatch(/^row-[\da-z]+$/);
});
