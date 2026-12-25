import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { isTimeAfter, isTimeBefore } from "#/src/functions.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { wholeTimes } from "#/tests/support/times.ts";

test.each([
  ["00:00:00", "00:00:00", false, false],
  ["00:00:00", "00:00:01", true, false],
  ["00:00:01", "00:00:00", false, true],
  ["00:01:00", "00:00:00", false, true],
  ["01:00:00", "00:00:01", false, true],
  ["9:30", "10:00:00", true, false],
  ["10:00", "10:00:00", false, false],
  ["noon", "10:00", false, false],
])("%s against %s: before %s, after %s", (value, compareTo, isBefore, isAfter) => {
  expect(isTimeBefore(value, compareTo)).toBe(isBefore);
  expect(isTimeAfter(value, compareTo)).toBe(isAfter);
});

test("times order as their seconds do", async (context) => {
  await assertProperty(
    context,
    fc.property(wholeTimes(99), wholeTimes(99), (one, other) => {
      expect(isTimeBefore(one.text, other.text)).toBe(one.total < other.total);
      expect(isTimeAfter(one.text, other.text)).toBe(one.total > other.total);
    }),
  );
});
