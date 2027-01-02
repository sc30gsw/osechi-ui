import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { countdownText, showsFractions } from "#/src/countdown-text.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { percentText, roundedDiff } from "#/src/stat-diff-text.ts";

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;

test.each([
  [90_061_000, "HH:mm:ss", "25:01:01"],
  [62 * minute + 5 * second, "mm:ss", "62:05"],
  [day + 2 * hour, "D HH:mm:ss", "1 02:00:00"],
  [3 * day + 1, "D", "4"],
  [1, "HH:mm:ss", "00:00:01"],
  [999, "ss.S", "00.9"],
  [1234, "s.SS", "1.23"],
  [1234, "s.SSS", "1.234"],
  [1234, "s.SSSS", "1.0234"],
  [5 * second, "[Stops at] ss [s]", "Stops at 05 s"],
  [5 * second, "h", "h"],
  [-5, "mm:ss", "00:00"],
  [Number.NaN, "HH:mm:ss", "00:00:00"],
  [Number.POSITIVE_INFINITY, "mm:ss", "00:00"],
])("%d ms in %s is %s", (ms, format, text) => {
  expect(countdownText(ms, format)).toBe(text);
});

test("a format shows fractions only with an S outside brackets", () => {
  expect(showsFractions("ss.SSS")).toBe(true);
  expect(showsFractions("ss [S]")).toBe(false);
});

test("for any time and format of whole units the written units add up to the time left, rounded up", async (context) => {
  const time = fc.integer({ min: 0, max: 400 * day });
  await assertProperty(
    context,
    fc.property(time, (ms) => {
      const [days, hours, minutes, seconds] = countdownText(ms, "D:HH:mm:ss")
        .split(":")
        .map(Number);
      expect(days * day + hours * hour + minutes * minute + seconds * second).toBe(
        Math.ceil(ms / second) * second,
      );
      expect(hours).toBeLessThan(24);
      expect(minutes).toBeLessThan(60);
      expect(seconds).toBeLessThan(60);
    }),
  );
});

test("for any change the rounded one is as far as its opposite, and never writes -0", async (context) => {
  await assertProperty(
    context,
    fc.property(fc.double({ min: -1e6, max: 1e6, noNaN: true }), (diff) => {
      const rounded = roundedDiff(diff);
      expect(Math.abs(rounded)).toBe(Math.abs(roundedDiff(-diff)));
      expect(Math.abs(rounded - diff)).toBeLessThanOrEqual(0.05 + 1e-9);
      expect(percentText(rounded)).not.toMatch(/^-0%$/);
    }),
  );
});
