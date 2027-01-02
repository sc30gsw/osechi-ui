import { expect, test } from "vite-plus/test";
import { meterShare, meterTone } from "#/src/meter-range.ts";

const range = { min: 0, max: 100 };

test.each([
  ["neither low nor high", { value: 50 }, undefined],
  ["the middle is best", { value: 50, low: 20, high: 80 }, "good"],
  ["the middle is best", { value: 20, low: 20, high: 80 }, "good"],
  ["the middle is best", { value: 19, low: 20, high: 80 }, "fair"],
  ["the middle is best", { value: 81, low: 20, high: 80 }, "fair"],
  ["less is better", { value: 50, low: 50, high: 80, optimum: 0 }, "good"],
  ["less is better", { value: 51, low: 50, high: 80, optimum: 0 }, "fair"],
  ["less is better", { value: 81, low: 50, high: 80, optimum: 0 }, "poor"],
  ["more is better", { value: 50, low: 20, high: 50, optimum: 100 }, "good"],
  ["more is better", { value: 20, low: 20, high: 50, optimum: 100 }, "fair"],
  ["more is better", { value: 19, low: 20, high: 50, optimum: 100 }, "poor"],
  ["only low", { value: 10, low: 20 }, "fair"],
  ["only high", { value: 90, high: 80 }, "fair"],
  ["a low above high", { value: 90, low: 60, high: 30 }, "poor"],
  ["an amount past the end", { value: 900, low: 50, high: 80, optimum: 0 }, "poor"],
] as const)("with %s, %o is %s", (_, given, tone) => {
  expect(meterTone({ ...range, ...given })).toBe(tone);
});

test.each([
  [{ value: 30, min: 20, max: 40 }, 50],
  [{ value: -5, min: 0, max: 100 }, 0],
  [{ value: 500, min: 0, max: 100 }, 100],
  [{ value: Number.NaN, min: 0, max: 100 }, 0],
  [{ value: 5, min: 5, max: 5 }, 100],
  [{ value: 4, min: 5, max: 5 }, 0],
])("%o fills %d of 100", (given, share) => {
  expect(meterShare(given)).toBe(share);
});
