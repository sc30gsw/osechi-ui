import { expect, test } from "vite-plus/test";
import {
  clearStep,
  fieldsStep,
  heldTime,
  hoursLeftStep,
  isHoldingAny,
  leftStep,
  pasteStep,
  presetStep,
} from "#/src/internal-time-picker.ts";

const options = {
  format: "24h",
  amPmLabels: { am: "AM", pm: "PM" },
  withSeconds: false,
  isDuration: false,
  min: undefined,
  max: undefined,
  pasteSplit: undefined,
} as const;
const twelve = { ...options, format: "12h" } as const;

test("a time is told once its last field is filled, and an empty one once it stops being whole", () => {
  const none = heldTime("", options);
  const withHours = fieldsStep(none, { ...none.fields, hours: 9 }, options);
  expect(withHours.tells, "the hours alone").toBeUndefined();
  const whole = fieldsStep(withHours.held, { ...withHours.held.fields, minutes: 5 }, options);
  expect(whole.tells, "both").toBe("09:05");
  const broken = fieldsStep(whole.held, { ...whole.held.fields, hours: null }, options);
  expect(broken.tells, "no hours").toBe("");
  expect(broken.held.fields.minutes, "the minutes stay").toBe(5);
  expect(
    fieldsStep(broken.held, { ...broken.held.fields, minutes: null }, options).tells,
    "nothing left",
  ).toBeUndefined();
});

test("a time of 12 hours waits for its day period", () => {
  const { held, tells } = fieldsStep(
    heldTime("", twelve),
    { ...heldTime("", twelve).fields, hours: 6 },
    twelve,
  );
  expect(tells).toBeUndefined();
  const whole = fieldsStep(held, { ...held.fields, minutes: 30 }, twelve).held;
  expect(fieldsStep(whole, { ...whole.fields, amPm: "PM" }, twelve).tells).toBe("18:30");
});

test("clearing empties every field and tells it, also from a part of a time", () => {
  const part = fieldsStep(
    heldTime("", options),
    { ...heldTime("", options).fields, hours: 9 },
    options,
  ).held;
  expect(isHoldingAny(part)).toBe(true);
  expect(clearStep().tells).toBe("");
  expect(isHoldingAny(clearStep().held)).toBe(false);
});

test("a preset is told as it is written", () => {
  const { held, tells } = presetStep("10:30:00", options);
  expect(tells).toBe("10:30:00");
  expect(held.text).toBe("10:30");
});

test.each([
  ["13:45", {}, "13:45"],
  ["noon", {}, undefined],
  ["07:00", { min: "08:00" }, "08:00"],
  ["25:00", {}, "23:59"],
  ["25:00", { isDuration: true }, "25:00"],
])("pasting %s with %o tells %s", (text, given, told) => {
  expect(pasteStep(text, { ...options, ...given })?.tells).toBe(told);
});

test.each([
  ["07:00", { min: "08:00" }, "08:00"],
  ["19:00", { max: "18:00" }, "18:00"],
  ["09:00", { min: "08:00", max: "18:00" }, undefined],
  ["07:00", {}, undefined],
  ["", { min: "08:00" }, undefined],
])("leaving a picker with %s and %o tells %s", (text, given, told) => {
  const limited = { ...options, ...given };
  expect(leftStep(heldTime(text, limited), limited)?.tells).toBe(told);
});

test("leaving the hours turns a zero into twelve on a clock of 12 hours alone", () => {
  const zero = fieldsStep(
    heldTime("09:30", twelve),
    { ...heldTime("09:30", twelve).fields, hours: 0 },
    twelve,
  ).held;
  expect(hoursLeftStep(zero, twelve)?.held.fields.hours).toBe(12);
  expect(hoursLeftStep(heldTime("00:30", options), options)).toBeUndefined();
});
