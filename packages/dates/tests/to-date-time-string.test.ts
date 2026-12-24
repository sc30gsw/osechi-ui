import { expect, test } from "vite-plus/test";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

onEveryTemporal(() => {
  test.each([
    ["2021-09-13", "2021-09-13 00:00:00"],
    ["2021-09-13T12:30:55", "2021-09-13 12:30:55"],
    ["2021-09-13 12:30:55", "2021-09-13 12:30:55"],
    ["2021-09-13 12:30:55.999", "2021-09-13 12:30:55"],
    ["2021-09-13 12:30", "2021-09-13 12:30:00"],
    ["Mon Sep 13 2021", "2021-09-13 00:00:00"],
    ["09/13/2021", "2021-09-13 00:00:00"],
  ])("writes the string %s as %s", (value, written) => {
    expect(toDateTimeString(value)).toBe(written);
  });

  test("reads a Date by its local fields", () => {
    expect(toDateTimeString(new Date(2021, 8, 13, 12, 30))).toBe("2021-09-13 12:30:00");
  });

  test("gives an empty value back as it is, and says so when the value is no date", () => {
    expect(toDateTimeString(null)).toBeNull();
    expect(toDateTimeString(undefined)).toBeUndefined();
    expect(toDateTimeString("")).toBe("");
    expect(toDateTimeString("noon")).toBe("Invalid Date");
  });
});
