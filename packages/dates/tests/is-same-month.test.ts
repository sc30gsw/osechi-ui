import { expect, test } from "vite-plus/test";
import { isSameMonth } from "#/src/is-same-month.ts";

test("two dates are in one month only when the year is the same too", () => {
  expect(isSameMonth("2022-05-01", new Date(2022, 4, 31, 23, 59))).toBe(true);
  expect(isSameMonth("2022-05-31", "2022-06-01")).toBe(false);
  expect(isSameMonth("2022-05-01", "2021-05-01")).toBe(false);
});

test("values that are no dates are the same as each other and as no date", () => {
  expect(isSameMonth("no date", "")).toBe(true);
  expect(isSameMonth("no date", "2022-05-01")).toBe(false);
});
