import { expect, test } from "vite-plus/test";
import {
  canStep,
  isAtBound,
  numberOnLeaving,
  type StepDirection,
  steppedNumber,
} from "#/src/number-steps.ts";
import { largeStepOf, type NumberBound } from "#/src/number-units.ts";

const numbers = { startValue: 0, isBigInt: false, min: undefined, max: undefined };

test.each<[string, StepDirection, NumberBound, object, unknown]>([
  ["", "increment", 1, {}, { value: 0, passed: undefined }],
  ["-", "increment", 1, { startValue: 5, max: 3 }, { value: 3, passed: undefined }],
  ["0.1", "increment", 0.2, {}, { value: 0.3, passed: undefined }],
  ["1.005", "increment", 0.01, {}, { value: 1.015, passed: undefined }],
  ["0", "decrement", 1e-7, {}, { value: -1e-7, passed: undefined }],
  ["9", "increment", 2, { max: 10 }, { value: 10, passed: "max" }],
  ["8", "increment", 2, { max: 10 }, { value: 10, passed: undefined }],
  ["1", "decrement", 2, { min: 0 }, { value: 0, passed: "min" }],
  ["-50", "increment", 1, { min: 0 }, { value: -49, passed: undefined }],
  ["9007199254740993", "increment", 1, {}, undefined],
  [
    "9007199254740993",
    "increment",
    1n,
    { isBigInt: true, startValue: 0n },
    { value: 9007199254740994n, passed: undefined },
  ],
  ["5", "increment", 10n, { isBigInt: true, max: 7n }, { value: 7n, passed: "max" }],
])("from %o, one %s of %s, with %o", (digits, direction, step, given, expected) => {
  expect(steppedNumber(digits, direction, step, { ...numbers, ...given })).toEqual(expected);
});

test("a large step is ten steps, with no rounding error", () => {
  expect([1, 0.1, 0.07, 5n].map(largeStepOf)).toEqual([10, 1, 0.7, 50n]);
});

const leaving = {
  allowLeadingZeros: true,
  clamps: true,
  isBigInt: false,
  max: undefined,
  min: undefined,
  trims: true,
};

test.each<[string, object, string]>([
  ["", {}, ""],
  ["-", {}, ""],
  [".", {}, ""],
  ["007", {}, "7"],
  ["-007.50", {}, "-7.5"],
  ["0.00", {}, "0"],
  ["-0", {}, "0"],
  ["10.0", {}, "10"],
  ["100", {}, "100"],
  ["5.", {}, "5."],
  [".50", {}, "0.5"],
  ["007.50", { trims: false }, "007.50"],
  ["007.50", { trims: false, allowLeadingZeros: false }, "7.50"],
  ["12", { max: 10 }, "10"],
  ["-3", { min: 0 }, "0"],
  ["12", { max: 10, clamps: false }, "12"],
  ["00012345678901234567890", {}, "12345678901234567890"],
  ["12345678901234567890", { max: 100 }, "100"],
  ["0012", { isBigInt: true, max: 10n }, "10"],
])("leaving %o with %o gives %o", (digits, given, expected) => {
  expect(numberOnLeaving(digits, { ...leaving, ...given })).toBe(expected);
});

test("a number at or past a bound is at it, and an empty field is at none", () => {
  const bounds = { min: 0, max: 10 };
  expect(["", "0", "-1", "5"].map((digits) => isAtBound(digits, "min", bounds))).toEqual([
    false,
    true,
    true,
    false,
  ]);
  expect(isAtBound("10.0", "max", bounds)).toBe(true);
  expect(isAtBound("5", "max", { min: undefined, max: Infinity })).toBe(false);
});

test("a field steps unless its number is too long for JavaScript", () => {
  expect(["", "-", "12", "9007199254740991"].map((digits) => canStep(digits, false))).toEqual([
    true,
    true,
    true,
    false,
  ]);
  expect(canStep("9007199254740991", true)).toBe(true);
});
