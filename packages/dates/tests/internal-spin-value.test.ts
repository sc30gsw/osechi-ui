import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  dayPeriodKeyStep,
  type FieldKey,
  spinKeyStep,
  spinValues,
  steppedSpinValue,
  typedSpinValue,
} from "#/src/internal-spin-value.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const minutes = { min: 0, max: 59 };
const hours = { min: 0, max: 23 };
const hoursOfTwelve = { min: 1, max: 12, allowTemporaryZero: true };
const durationHours = { min: 0, max: Infinity, disableAutoAdvance: true };
const days = { min: 1, max: 30, typingMax: 31 };
const years = { min: 0, max: 9999, disableAutoAdvance: true, maxDigits: 4 };

test.each([
  ["5", minutes, 5, false],
  ["6", minutes, 6, true],
  ["59", minutes, 59, true],
  ["05", minutes, 5, false],
  ["2", hours, 2, false],
  ["3", hours, 3, true],
  ["23", hours, 23, true],
  ["24", hours, 4, true],
  ["0", minutes, 0, false],
  ["00", minutes, 0, true],
  ["003", minutes, 3, true],
  ["1a2", minutes, 12, true],
  ["0", hoursOfTwelve, 0, false],
  ["0", { min: 1, max: 12 }, 1, false],
  ["013", hoursOfTwelve, 3, true],
  ["125", durationHours, 125, false],
  ["009", durationHours, 9, false],
  ["31", days, 31, true],
  ["202", years, 202, false],
  ["2026", years, 2026, true],
])("typing %s with %o gives %d, complete: %s", (text, options, value, isComplete) => {
  expect(typedSpinValue(text, options)).toEqual({ value, isComplete });
});

test("a text without a digit types nothing", () => {
  expect(typedSpinValue("", minutes)).toBeNull();
  expect(typedSpinValue("--", minutes)).toBeNull();
});

test("a typed value is within its limits, whatever was typed", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.stringMatching(/^\d{1,6}$/),
      fc.constantFrom(minutes, hours, { min: 1, max: 12 }, days),
      (text, options) => {
        const typed = typedSpinValue(text, options);

        expect(typed?.value).toBeGreaterThanOrEqual(options.min);
        expect(typed?.value).toBeLessThanOrEqual("typingMax" in options ? 31 : options.max);
      },
    ),
  );
});

test.each([
  [null, 1, { ...minutes, step: 1 }, 0],
  [null, 1, { min: 1, max: 12, step: 1 }, 1],
  [null, -1, { ...minutes, step: 1 }, 59],
  [null, -1, { ...minutes, step: 5 }, 55],
  [null, -1, { min: 0, max: Infinity, step: 1 }, 0],
  [10, 1, { ...minutes, step: 5 }, 15],
  [10, -1, { ...minutes, step: 5 }, 5],
  [3, -1, { ...minutes, step: 5 }, 0],
  [55, 1, { ...minutes, step: 5 }, 55],
  [58, 1, { ...minutes, step: 5 }, 55],
  [59, 1, { ...minutes, step: 1 }, 59],
  [23, 1, { min: 0, max: Infinity, step: 1 }, 24],
] as const)("from %s, a step of %d in %o gives %d", (value, direction, range, stepped) => {
  expect(steppedSpinValue(value, direction, range)).toBe(stepped);
});

const pressed = (key: string, held: Partial<FieldKey> = {}): FieldKey => ({
  key,
  code: "",
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  isComposing: false,
  ...held,
});

const everyMinute = { ...minutes, step: 1 };
const typed = { isAllSelected: false, separator: ":" };
const selected = { isAllSelected: true, separator: ":" };

test.each([
  ["Home", 30, typed, { value: 0 }],
  ["End", 30, typed, { value: 59 }],
  ["ArrowUp", 30, typed, { value: 31 }],
  ["ArrowDown", 30, typed, { value: 29 }],
  ["ArrowDown", null, typed, { value: 59 }],
  ["ArrowRight", 30, typed, { moves: "next" }],
  ["ArrowLeft", 30, typed, { moves: "previous" }],
  ["Backspace", 30, typed, { value: null }],
  ["Delete", 30, typed, { value: null }],
  ["Backspace", null, typed, { moves: "previous" }],
  [":", 30, typed, { moves: "next" }],
  [":", 30, selected, {}],
  [":", null, typed, {}],
  ["0", 0, typed, { moves: "next" }],
  ["0", 0, selected, undefined],
  ["0", 3, typed, undefined],
  ["5", 3, typed, undefined],
  ["Tab", 3, typed, undefined],
] as const)("%s in a field that holds %s with %o does %o", (key, value, field, step) => {
  expect(spinKeyStep(pressed(key), { value, ...field }, everyMinute)).toEqual(step);
});

test("End is left to the browser in a field with no last value", () => {
  const field = { value: 5, ...typed };
  expect(spinKeyStep(pressed("End"), field, { ...durationHours, step: 1 })).toBeUndefined();
});

test.each(["ctrlKey", "metaKey", "altKey", "isComposing"] as const)(
  "a key with %s is the browser's, but one that erases",
  (held) => {
    const field = { value: 30, ...typed };
    for (const key of ["Home", "ArrowUp", "ArrowRight", ":"]) {
      expect(spinKeyStep(pressed(key, { [held]: true }), field, everyMinute), key).toBeUndefined();
    }
    expect(spinKeyStep(pressed("Backspace", { [held]: true }), field, everyMinute)).toEqual({
      value: null,
    });
    const ofTheKeyA = pressed("a", { code: "KeyA", [held]: true });
    expect(dayPeriodKeyStep(ofTheKeyA, "PM", { am: "AM", pm: "PM" })).toBeUndefined();
  },
);

test.each([
  ["Home", "", "PM", { value: "AM" }],
  ["End", "", "AM", { value: "PM" }],
  ["a", "KeyA", "PM", { value: "AM" }],
  ["p", "KeyP", null, { value: "PM" }],
  ["ArrowUp", "ArrowUp", "AM", { value: "PM" }],
  ["ArrowDown", "ArrowDown", "PM", { value: "AM" }],
  ["ArrowUp", "ArrowUp", null, { value: "AM" }],
  ["ArrowLeft", "ArrowLeft", "AM", { moves: "previous" }],
  ["Backspace", "Backspace", "AM", { value: null }],
  ["Delete", "Delete", null, { moves: "previous" }],
  ["x", "KeyX", "AM", undefined],
] as const)("%s (%s) on the day period %s does %o", (key, code, value, step) => {
  expect(dayPeriodKeyStep(pressed(key, { code }), value, { am: "AM", pm: "PM" })).toEqual(step);
});

test.each([
  [{ min: 0, max: 59, step: 15 }, [0, 15, 30, 45]],
  [{ min: 1, max: 12, step: 5 }, [1, 6, 11]],
  [{ min: 0, max: 23, step: 24 }, [0]],
  [{ min: 0, max: 59, step: 0 }, [0]],
  [{ min: 0, max: 59, step: -1 }, [0]],
])("the list for %o is %o", (range, values) => {
  expect(spinValues(range)).toEqual(values);
});
