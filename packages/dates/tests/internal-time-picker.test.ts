import { expect, test } from "vite-plus/test";
import {
  clampStep,
  clearStep,
  fieldsStep,
  hoursLeftStep,
  hoursStep,
  isHoldingAny,
  pasteStep,
  timeStep,
} from "#/src/internal-time-picker.ts";

const settings = {
  type: "time",
  format: "24h",
  amPmLabels: { am: "AM", pm: "PM" },
  withSeconds: false,
  min: undefined,
  max: undefined,
} as const;
const twelve = { ...settings, format: "12h" } as const;
const none = clearStep().fields;

test("a time is told once its last field is filled, and an empty one once it stops being whole", () => {
  const withHours = fieldsStep(none, { hours: 9 }, settings);
  expect(withHours.tells, "the hours alone").toBeUndefined();
  const whole = fieldsStep(withHours.fields, { minutes: 5 }, settings);
  expect(whole.tells, "both").toBe("09:05");
  const broken = fieldsStep(whole.fields, { hours: null }, settings);
  expect(broken.tells, "no hours").toBe("");
  expect(broken.fields.minutes, "the minutes stay").toBe(5);
  expect(
    fieldsStep(broken.fields, { minutes: null }, settings).tells,
    "nothing left",
  ).toBeUndefined();
});

test("a time of 12 hours waits for its day period", () => {
  const withoutPeriod = fieldsStep(none, { hours: 6, minutes: 30 }, twelve);
  expect(withoutPeriod.tells).toBeUndefined();
  expect(fieldsStep(withoutPeriod.fields, { amPm: "pm" }, twelve).tells).toBe("18:30");
});

test("clearing empties every field and tells it, also from a part of a time", () => {
  expect(isHoldingAny(fieldsStep(none, { hours: 9 }, settings).fields)).toBe(true);
  expect(clearStep().tells).toBe("");
  expect(isHoldingAny(clearStep().fields)).toBe(false);
});

test.each([
  ["10:30:15", settings, "10:30"],
  ["9:30", settings, "09:30"],
  ["30:15", settings, "23:59"],
  ["30:15", { ...settings, type: "duration" }, "30:15"],
  ["noon", settings, ""],
] as const)("a given %s is told as the fields hold it", (text, given, told) => {
  expect(timeStep(text, given).tells).toBe(told);
});

test.each([
  [14, twelve, 2],
  [12, twelve, 12],
  [24, twelve, 12],
  [0, twelve, 0],
  [14, settings, 14],
  [null, twelve, null],
  [24, settings, 23],
  [-1, settings, 0],
  [Number.NaN, settings, null],
  [30, { ...settings, type: "duration" }, 30],
] as const)("%s hours on that clock are %s", (hours, given, shown) => {
  expect(hoursStep(none, hours, given).fields.hours).toBe(shown);
});

test.each([
  ["13:45", {}, "13:45"],
  ["noon", {}, undefined],
  ["07:00", { min: "08:00" }, "08:00"],
  ["25:00", {}, "23:59"],
  ["25:00", { type: "duration" }, "25:00"],
] as const)("pasting %s with %o tells %s", (text, given, told) => {
  expect(pasteStep(text, { ...settings, ...given })?.tells).toBe(told);
});

test.each([
  ["07:00", { min: "08:00" }, "08:00"],
  ["19:00", { max: "18:00" }, "18:00"],
  ["09:00", { min: "08:00", max: "18:00" }, undefined],
  ["07:00", {}, undefined],
  ["", { min: "08:00" }, undefined],
])("clamping %s to %o tells %s", (text, given, told) => {
  const limited = { ...settings, ...given };
  expect(clampStep(timeStep(text, limited).fields, limited)?.tells).toBe(told);
});

test("leaving the hours turns a zero into twelve on a clock of 12 hours alone", () => {
  const zero = fieldsStep(timeStep("09:30", twelve).fields, { hours: 0 }, twelve).fields;
  expect(hoursLeftStep(zero, twelve)?.fields.hours).toBe(12);
  expect(hoursLeftStep(timeStep("00:30", settings).fields, settings)).toBeUndefined();
});
