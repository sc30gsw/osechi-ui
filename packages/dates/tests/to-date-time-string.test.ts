import { afterEach, expect, test, vi } from "vite-plus/test";
import { platformTemporal } from "#/src/internal-temporal.ts";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

onEveryTemporal(() => {
  test.each([
    ["2021-09-13", "2021-09-13 00:00:00"],
    ["2021-09-13T12:30:55", "2021-09-13 12:30:55"],
    ["2021-09-13 12:30:55", "2021-09-13 12:30:55"],
    ["2021-09-13 12:30:55.999", "2021-09-13 12:30:55"],
    ["2021-09-13 12:30:55.123456", "2021-09-13 12:30:55"],
    ["2021-09-13 12:30", "2021-09-13 12:30:00"],
    ["20210913103055", "2021-09-13 10:30:55"],
    ["2021-09-1310:30", "2021-09-13 10:30:00"],
    ["2021-09-13T", "2021-09-13 00:00:00"],
    ["20210913T103055", "2021-09-13 10:30:55"],
    ["Mon Sep 13 2021", "2021-09-13 00:00:00"],
    ["09/13/2021", "2021-09-13 00:00:00"],
  ])("writes the string %s as %s", (value, written) => {
    expect(toDateTimeString(value)).toBe(written);
  });

  test("writes a time that the local clock skips as it was given", () => {
    vi.stubEnv("TZ", "America/New_York");

    expect(new Date(2026, 2, 8, 2, 30).getHours()).toBe(3);
    expect(toDateTimeString("2026-03-08 02:30:00")).toBe("2026-03-08 02:30:00");
    expect(toDateTimeString("2026-03-08 02:30:00.000")).toBe("2026-03-08 02:30:00");
  });

  test("reads a Date by its local fields", () => {
    expect(toDateTimeString(new Date(2021, 8, 13, 12, 30))).toBe("2021-09-13 12:30:00");
  });

  test("reads a Date in UTC where the machine names no time zone", () => {
    vi.stubEnv("TZ", "");

    expect(toDateTimeString(new Date(Date.UTC(2021, 8, 13, 20)))).toBe("2021-09-13 20:00:00");
    vi.spyOn(platformTemporal().Now, "timeZoneId").mockImplementation(vi.fn());
    expect(toDateTimeString(new Date(Date.UTC(2021, 8, 13, 20)))).toBe("2021-09-13 20:00:00");
  });

  test("gives an empty value back as it is, and says so when the value is no date", () => {
    expect(toDateTimeString(null)).toBeNull();
    expect(toDateTimeString(undefined)).toBeUndefined();
    expect(toDateTimeString("")).toBe("");
    expect(toDateTimeString("noon")).toBe("Invalid Date");
  });
});
