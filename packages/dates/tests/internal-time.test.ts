import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  clampTime,
  clockText,
  digitsOfHours,
  isSameTime,
  secondsOfTime,
  timeOfSeconds,
  timeParts,
} from "#/src/internal-time.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { wholeTimes } from "#/tests/support/times.ts";

const anyDay = { min: undefined, max: undefined, withSeconds: true };

test.each([
  ["12:30:45", { hours: 12, minutes: 30, seconds: 45 }],
  ["12:30", { hours: 12, minutes: 30, seconds: null }],
  ["12", { hours: 12, minutes: null, seconds: null }],
  ["9:30 AM", { hours: 9, minutes: null, seconds: null }],
  ["Note: call back", { hours: null, minutes: null, seconds: null }],
  [":30", { hours: 0, minutes: 30, seconds: null }],
  ["100:05:06", { hours: 100, minutes: 5, seconds: 6 }],
])("splits %s, and gives null for a part that is missing or no number", (time, parts) => {
  expect(timeParts(time)).toEqual(parts);
});

test("writes each part with two digits, and a longer one whole", () => {
  expect(clockText([0, 9, 10])).toBe("00:09:10");
  expect(clockText([123, 4])).toBe("123:04");
});

test.each([
  ["00:00:00", 0],
  ["00:00:01", 1],
  ["00:01:00", 60],
  ["01:00:00", 3600],
  ["01:01:01", 3661],
  ["12:34:56", 45_296],
  ["100:00:00", 360_000],
])("%s is %d seconds, and back", (time, seconds) => {
  expect(secondsOfTime(time)).toBe(seconds);
  expect(timeOfSeconds(seconds)).toBe(time);
});

test("counts a part that is missing as zero, and a text that is no time as no number", () => {
  expect(secondsOfTime("2")).toBe(7200);
  expect(secondsOfTime("2:30")).toBe(9000);
  expect(secondsOfTime("noon")).toBeNaN();
});

test("a time survives the way to seconds and back, past 23 hours too", async (context) => {
  await assertProperty(
    context,
    fc.property(wholeTimes(999), ({ text, total }) => {
      expect(secondsOfTime(text)).toBe(total);
      expect(timeOfSeconds(total)).toBe(text);
    }),
  );
});

test.each([
  ["12:30:45", "10:00:00", "15:00:00", "12:30:45"],
  ["09:30:45", "10:00:00", "15:00:00", "10:00:00"],
  ["16:30:45", "10:00:00", "15:00:00", "15:00:00"],
  ["16:30:45", undefined, "15:00:00", "15:00:00"],
  ["00:00:00", undefined, "15:00:00", "00:00:00"],
  ["09:30:45", "10:00:00", undefined, "10:00:00"],
  ["23:59:59", "10:00:00", undefined, "23:59:59"],
  ["23:59:59", undefined, undefined, "23:59:59"],
  ["30:00:00", "", "", "30:00:00"],
])("clamps %s between %s and %s to %s", (time, min, max, clamped) => {
  expect(clampTime(time, { min, max, withSeconds: true })).toBe(clamped);
});

test.each([
  ["12:30:45", "10:00:00", "15:00:00", "12:30"],
  ["16:30:45", "10:00:00", "15:00:00", "15:00"],
  ["09:00", "09:00:30", undefined, "09:01"],
  ["17:05", undefined, "17:00:30", "17:00"],
])(
  "clamps %s between %s and %s to the whole minute %s, inside the limits",
  (time, min, max, clamped) => {
    expect(clampTime(time, { min, max, withSeconds: false })).toBe(clamped);
  },
);

test("a clamped time is the nearest one between the limits", async (context) => {
  await assertProperty(
    context,
    fc.property(wholeTimes(99), wholeTimes(99), wholeTimes(99), (time, one, other) => {
      const [min, max] = one.total <= other.total ? [one, other] : [other, one];
      const clamped = clampTime(time.text, { min: min.text, max: max.text, withSeconds: true });

      expect(clamped).toBe([min, time, max].toSorted((a, b) => a.total - b.total)[1].text);
      expect(clampTime(time.text, anyDay)).toBe(time.text);
    }),
  );
});

test("two times are the same when each part is, seconds only when they are shown", () => {
  expect(isSameTime("12:34:55", "12:34:55", true)).toBe(true);
  expect(isSameTime("12:34:55", "12:34:56", true)).toBe(false);
  expect(isSameTime("12:34:55", "12:34:56", false)).toBe(true);
  expect(isSameTime("12:34:55", "12:35:55", false)).toBe(false);
  expect(isSameTime("12:34:55", "13:34:55", false)).toBe(false);
  expect(isSameTime("9:05", "09:05", true)).toBe(true);
  expect(isSameTime("12:34", "12:34:00", true)).toBe(false);
});

test.each([
  [null, 2, 2],
  [7, 2, 2],
  [100, 2, 3],
  [100, 4, 4],
  [null, 1, 2],
])("hours of %s, at least %d digits, take %d digits", (hours, minHoursDigits, digits) => {
  expect(digitsOfHours(hours, minHoursDigits)).toBe(digits);
});
