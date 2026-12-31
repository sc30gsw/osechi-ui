import * as fc from "fast-check";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import {
  pastedTime,
  readTimeFields,
  timeLabel,
  writeTimeFields,
} from "#/src/internal-time-fields.ts";
import { secondsOfTime } from "#/src/internal-time.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";
import { malformedTimes, wholeTimes } from "#/tests/support/times.ts";

const amPmLabels = { am: "am", pm: "pm" };
const nothing = { hours: null, minutes: null, seconds: null, amPm: null };
const written24 = { type: "duration", format: "24h", amPmLabels, withSeconds: true } as const;
const written12 = { type: "time", format: "12h", amPmLabels, withSeconds: true } as const;
const pasting = {
  ...written24,
  type: "time",
  min: undefined,
  max: undefined,
} as const;

test.each([
  ["12:30:45", "24h", { hours: 12, minutes: 30, seconds: 45, amPm: null }],
  ["12:30", "24h", { hours: 12, minutes: 30, seconds: null, amPm: null }],
  ["100:30", "24h", { hours: 23, minutes: 59, seconds: 59, amPm: null }],
  ["30:15", "12h", { hours: 11, minutes: 59, seconds: 59, amPm: "pm" }],
  ["12:30:45", "12h", { hours: 12, minutes: 30, seconds: 45, amPm: "pm" }],
  ["12:30", "12h", { hours: 12, minutes: 30, seconds: null, amPm: "pm" }],
  ["00:05", "12h", { hours: 12, minutes: 5, seconds: null, amPm: "am" }],
  ["11:59", "12h", { hours: 11, minutes: 59, seconds: null, amPm: "am" }],
  ["6:30 PM", "24h", { hours: 18, minutes: 30, seconds: null, amPm: null }],
  ["12:05 am", "12h", { hours: 12, minutes: 5, seconds: null, amPm: "am" }],
  ["13:00 pm", "12h", nothing],
  ["10:75", "24h", nothing],
  ["12:3o", "24h", nothing],
  ["18", "12h", nothing],
  ["", "24h", nothing],
  ["", "12h", nothing],
  ["noon:30", "12h", nothing],
] as const)("reads %s on a %s clock", (time, format, fields) => {
  expect(readTimeFields(time, { type: "time", format, amPmLabels })).toEqual(fields);
});

test("a duration keeps its hours past the day", () => {
  const settings = { type: "duration", format: "24h", amPmLabels } as const;
  expect(readTimeFields("100:30", settings).hours).toBe(100);
});

test.each([
  [{ hours: 10, minutes: 10, seconds: 10, amPm: "am" }, written24, "10:10:10"],
  [{ hours: 100, minutes: 5, seconds: 0, amPm: null }, written24, "100:05:00"],
  [{ hours: 10, minutes: 10, seconds: 10, amPm: "am" }, written12, "10:10:10"],
  [{ hours: 10, minutes: 10, seconds: 10, amPm: "pm" }, written12, "22:10:10"],
  [{ hours: 12, minutes: 10, seconds: 10, amPm: "am" }, written12, "00:10:10"],
  [{ hours: 12, minutes: 10, seconds: 10, amPm: "pm" }, written12, "12:10:10"],
  [
    { hours: 10, minutes: 10, seconds: null, amPm: "am" },
    { ...written12, withSeconds: false },
    "10:10",
  ],
  [
    { hours: 10, minutes: 10, seconds: null, amPm: null },
    { ...written24, withSeconds: false },
    "10:10",
  ],
] as const)("writes %o as a time of the day", (fields, written, time) => {
  expect(writeTimeFields(fields, written)).toBe(time);
});

test.each([
  [{ hours: null, minutes: 10, seconds: 10, amPm: "am" }, written24],
  [{ hours: 10, minutes: null, seconds: 10, amPm: "am" }, written24],
  [{ hours: 10, minutes: 10, seconds: null, amPm: "am" }, written24],
  [{ hours: 10, minutes: 10, seconds: null, amPm: "am" }, written12],
  [{ hours: 10, minutes: 10, seconds: 10, amPm: null }, written12],
  [{ hours: 10, minutes: 75, seconds: 10, amPm: null }, written24],
  [{ hours: 1.5, minutes: 10, seconds: 10, amPm: null }, written24],
] as const)("writes nothing for %o, which holds no time", (fields, written) => {
  expect(writeTimeFields(fields, written)).toBe("");
});

test("a time survives its fields on both clocks", async (context) => {
  await assertProperty(
    context,
    fc.property(wholeTimes(), fc.constantFrom(written24, written12), ({ text }, written) => {
      expect(writeTimeFields(readTimeFields(text, written), written)).toBe(text);
    }),
  );
});

test.each([
  ["12:00:00", "12h", true, "12:00:00 pm"],
  ["00:00:00", "12h", true, "12:00:00 am"],
  ["18:30:56", "24h", true, "18:30:56"],
  ["18:30", "24h", true, "18:30:00"],
  ["18:30", "24h", false, "18:30"],
  ["18:30", "12h", false, "6:30 pm"],
  ["18:30", "12h", true, "6:30:00 pm"],
  [new Date(2021, 1, 1, 18, 30, 56), "24h", true, "18:30:56"],
  [new Date(2021, 1, 1, 18, 30), "24h", false, "18:30"],
  [new Date(2021, 1, 1, 8, 5), "12h", false, "8:05 am"],
  [new Date(2021, 1, 1, 18, 30), "12h", true, "6:30:00 pm"],
] as const)("shows %s on a %s clock, seconds %s, as %s", (value, format, withSeconds, label) => {
  expect(timeLabel(value, { format, amPmLabels, withSeconds })).toBe(label);
});

onEveryTemporal(() => {
  test("shows the local time of a Date", () => {
    vi.stubEnv("TZ", "Asia/Tokyo");
    onTestFinished(() => {
      vi.unstubAllEnvs();
    });

    expect(timeLabel(new Date("2021-02-01T09:30:56Z"), written24)).toBe("18:30:56");
  });
});

test("shows nothing for a value that holds no hours or no minutes", () => {
  expect(timeLabel("", written24)).toBeNull();
  expect(timeLabel("noon:30", written12)).toBeNull();
  expect(timeLabel("18", written24)).toBeNull();
  expect(timeLabel(new Date(Number.NaN), written24)).toBeNull();
});

test.each([
  ["18:30:15", {}, "18:30:15"],
  ["18:30:15", { withSeconds: false }, "18:30"],
  ["18:30:15", { format: "12h" }, "18:30:15"],
  ["6:30:15 PM", { format: "12h" }, "18:30:15"],
  ["6:30:15 PM", {}, "18:30:15"],
  ["25:00:00", {}, "23:59:59"],
  ["25:00:00", { type: "duration" }, "25:00:00"],
  ["25:00:00", { type: "duration", max: "24:00:00" }, "24:00:00"],
  ["08:00:00", { min: "09:00:00" }, "09:00:00"],
  ["18:00:00", { max: "17:00:00" }, "17:00:00"],
] as const)("pastes %s with %o as %s", (text, options, time) => {
  expect(pastedTime(text, { ...pasting, ...options }, undefined)).toBe(time);
});

test("pastes nothing for a text that does not hold every field shown", () => {
  expect(pastedTime("", pasting, undefined)).toBeNull();
  expect(pastedTime("18:30", pasting, undefined)).toBeNull();
  expect(pastedTime("-1:30:00", pasting, undefined)).toBeNull();
  expect(pastedTime("13:30:00 PM", pasting, undefined)).toBeNull();
});

test("a pasteSplit reads the text in place of the usual reader", () => {
  const pasteSplit = vi.fn(() => ({ hours: 6, minutes: 30, seconds: 0, amPm: "PM" }));

  expect(pastedTime("half past six", { ...pasting, format: "12h" }, pasteSplit)).toBe("18:30:00");
  expect(pasteSplit).toHaveBeenCalledExactlyOnceWith({
    time: "half past six",
    format: "12h",
    amPmLabels,
  });
});

test("a pasteSplit that finds no time in the text pastes nothing", () => {
  expect(pastedTime("tomorrow", pasting, () => null)).toBeNull();
});

test("whatever is pasted gives a time inside the limits or nothing", async (context) => {
  const pieces = fc.constantFrom("0", "7", "12", "59", "99", ":", ":", "-", ".", " ", "e", "x");
  const texts = fc.array(pieces, { maxLength: 8 }).map((some) => some.join(""));
  await assertProperty(
    context,
    fc.property(
      fc.oneof(texts, fc.string(), fc.constantFrom(...malformedTimes)),
      fc.constantFrom("12h", "24h"),
      fc.boolean(),
      (text, format, withSeconds) => {
        const time = pastedTime(text, { ...pasting, format, withSeconds }, undefined);
        if (time === null) return;

        expect(secondsOfTime(time)).toBeGreaterThanOrEqual(0);
        expect(secondsOfTime(time)).toBeLessThanOrEqual(86_399);
      },
    ),
    { numRuns: 1000, examples: malformedTimes.map((text) => [text, "24h", false]) },
  );
});
