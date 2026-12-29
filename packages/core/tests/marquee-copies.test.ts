import { expect, test } from "vite-plus/test";
import { copiesAsked, copiesToFill } from "#/src/marquee-copies.ts";

test.each([
  [undefined, 4],
  [6, 6],
  [2.9, 2],
  [0, 1],
  [-3, 1],
  [Number.NaN, 4],
  [Number.POSITIVE_INFINITY, 4],
])("repeat %s asks for %d copies", (repeat, copies) => {
  expect(copiesAsked(repeat)).toBe(copies);
});

test.each([
  [200, 100, 3],
  [201, 100, 4],
  [0, 100, 1],
  [200, 0, 0],
])("%d pixels are filled by %d-pixel copies while one leaves: %d", (available, step, copies) => {
  expect(copiesToFill(available, step)).toBe(copies);
});
