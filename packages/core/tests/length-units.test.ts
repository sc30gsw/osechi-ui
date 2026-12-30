import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const { em, px, rem } = (await import("#/dist/index.js")) as typeof Library;

test.each([
  [16, "calc(1rem * var(--osechi-scale))"],
  ["16", "calc(1rem * var(--osechi-scale))"],
  ["16px", "calc(1rem * var(--osechi-scale))"],
  [-8, "calc(-0.5rem * var(--osechi-scale))"],
  [0, "0rem"],
  ["8px 0", "calc(0.5rem * var(--osechi-scale)) 0rem"],
  ["1px, 2px", "calc(0.0625rem * var(--osechi-scale)), calc(0.125rem * var(--osechi-scale))"],
  ["8px auto", "calc(0.5rem * var(--osechi-scale)) auto"],
  ["2rem", "2rem"],
  ["50%", "50%"],
  ["", ""],
  ["calc(100% - 10px)", "calc(100% - 10px)"],
  ["8px var(--gap, 4px)", "calc(0.5rem * var(--osechi-scale)) var(--gap, 4px)"],
  ["max(1px, min(2px, 3px)) 16px", "max(1px, min(2px, 3px)) calc(1rem * var(--osechi-scale))"],
])("rem(%j) is %j", (value, expected) => {
  expect(rem(value)).toBe(expected);
});

test.each([
  [768, "48em"],
  ["768px", "48em"],
  [0, "0em"],
  ["48em", "48em"],
])("em(%j) is %j", (value, expected) => {
  expect(em(value)).toBe(expected);
});

test.each([
  [16, 16],
  ["16", 16],
  [" 16px ", 16],
  ["-1.5rem", -24],
  ["2em", 32],
  ["1e2px", 100],
  [em(0.00001), 0.00001],
  ["calc(1rem * var(--osechi-scale))", 16],
  ["", Number.NaN],
  ["50%", Number.NaN],
  ["8px 16px", Number.NaN],
  ["calc(100% - 1rem)", Number.NaN],
])("px(%j) is %d", (value, expected) => {
  expect(px(value)).toBe(expected);
});

test("px reads back what rem and em give for a number of pixels", async (context) => {
  await assertProperty(
    context,
    fc.property(fc.integer({ min: -4096, max: 4096 }), (pixels) => {
      expect(px(rem(pixels))).toBeCloseTo(pixels, 6);
      expect(px(em(pixels))).toBeCloseTo(pixels, 6);
    }),
  );
});
