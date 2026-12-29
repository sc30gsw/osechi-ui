import { expect, test } from "vite-plus/test";
import {
  dayPeriodAtTheEnd,
  dayPeriodKeyStep,
  dayPeriodTextStep,
  hourOfTheDay,
} from "#/src/internal-day-period.ts";
import type { FieldKey } from "#/src/internal-spin-value.ts";

const latin = { am: "AM", pm: "PM" };
const japanese = { am: "午前", pm: "午後" };
const cyrillic = { am: "ДП", pm: "ПП" };

const pressed = (key: string, held: Partial<FieldKey> = {}): FieldKey => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  isComposing: false,
  ...held,
});

test.each([
  ["Home", "pm", "", { value: "am", typed: "" }],
  ["End", "am", "", { value: "pm", typed: "" }],
  ["ArrowUp", "am", "", { value: "pm", typed: "" }],
  ["ArrowDown", "pm", "", { value: "am", typed: "" }],
  ["ArrowUp", null, "", { value: "am", typed: "" }],
  ["ArrowLeft", "am", "", { moves: "previous", typed: "" }],
  ["Backspace", "am", "", { value: null, typed: "" }],
  ["Delete", null, "", { moves: "previous", typed: "" }],
  ["Backspace", null, "午", { typed: "" }],
  ["Backspace", "am", "午", { value: null, typed: "" }],
  ["Tab", "am", "", undefined],
  [" ", "am", "", undefined],
] as const)("%s on %s with %o typed does %o", (key, value, typed, step) => {
  expect(dayPeriodKeyStep(pressed(key), { value, typed }, latin)).toEqual(step);
});

test.each([
  ["a", latin, "", { value: "am", typed: "" }],
  ["P", latin, "", { value: "pm", typed: "" }],
  ["x", latin, "", { typed: "" }],
  ["午", japanese, "", { typed: "午" }],
  ["後", japanese, "午", { value: "pm", typed: "" }],
  ["午", japanese, "午", { typed: "午" }],
  ["p", japanese, "午", { value: "pm", typed: "" }],
  ["x", japanese, "午", { typed: "午" }],
  ["п", cyrillic, "", { value: "pm", typed: "" }],
] as const)("the key %s among %o, with %o typed, does %o", (key, labels, typed, step) => {
  expect(dayPeriodKeyStep(pressed(key), { value: null, typed }, labels)).toEqual(step);
});

test.each(["ctrlKey", "metaKey", "altKey", "isComposing"] as const)(
  "a letter with %s is left to the browser",
  (held) => {
    const key = pressed("a", { [held]: true });
    expect(dayPeriodKeyStep(key, { value: null, typed: "" }, latin)).toBeUndefined();
  },
);

test("Backspace while an input method composes is left to the browser", () => {
  const key = pressed("Backspace", { isComposing: true });
  expect(dayPeriodKeyStep(key, { value: "am", typed: "" }, japanese)).toBeUndefined();
});

test.each([
  ["", latin, "", { value: null, typed: "" }],
  ["AMpm", latin, "", { value: "pm", typed: "" }],
  ["AMp", latin, "", { value: "pm", typed: "" }],
  ["--午", japanese, "", { typed: "午" }],
  ["午前午後", japanese, "", { value: "pm", typed: "" }],
  ["AM?", latin, "", { typed: "" }],
] as const)("the text %s among %o, with %o typed, does %o", (text, labels, typed, step) => {
  expect(dayPeriodTextStep(text, typed, labels)).toEqual(step);
});

test("a time names its period at its end, in any case, and an empty label names none", () => {
  expect(dayPeriodAtTheEnd("6:30 pm", latin)).toEqual({ period: "pm", before: "6:30 " });
  expect(dayPeriodAtTheEnd("6:30", latin)).toBeNull();
  expect(dayPeriodAtTheEnd("6:30", { am: "", pm: "" })).toBeNull();
});

test.each([
  [12, "am", 0],
  [12, "pm", 12],
  [1, "pm", 13],
  [11, "am", 11],
] as const)("%s %s is the hour %s of the day", (hours, period, hour) => {
  expect(hourOfTheDay(hours, period)).toBe(hour);
});
