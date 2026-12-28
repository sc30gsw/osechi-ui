import { expect, test } from "vite-plus/test";
import { addPeriods, isSamePeriod, periodStart } from "#/src/internal-periods.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

onEveryTemporal(() => {
  test.each([
    ["2026-05-15", "day", "2026-05-15"],
    ["2026-05-15 13:45:10", "day", "2026-05-15"],
    ["2026-05-31", "month", "2026-05-01"],
    ["2026-01-01", "quarter", "2026-01-01"],
    ["2026-03-31", "quarter", "2026-01-01"],
    ["2026-05-31", "quarter", "2026-04-01"],
    ["2026-12-31", "quarter", "2026-10-01"],
    ["2024-02-29", "year", "2024-01-01"],
    ["2020-01-01", "decade", "2020-01-01"],
    ["2029-12-31", "decade", "2020-01-01"],
    ["0000-08-09", "decade", "0000-01-01"],
    ["-000001-12-31", "decade", "-000010-01-01"],
    ["not a date", "month", "Invalid Date"],
  ] as const)("%s is in the %s that starts on %s", (date, period, start) => {
    expect(periodStart(date, period)).toBe(start);
  });

  test("two dates are in one period only when it starts on the same day", () => {
    expect(isSamePeriod("2026-04-01", "2026-06-30", "quarter")).toBe(true);
    expect(isSamePeriod("2026-05-01", "2025-05-01", "month")).toBe(false);
    expect(isSamePeriod("2026-05-15 10:00:00", "2026-05-15", "day")).toBe(true);
  });

  test("a text that is no date is in no period, not even its own", () => {
    expect(isSamePeriod("not a date", "not a date", "day")).toBe(false);
  });

  test.each([
    ["2026-02-28", 1, "day", "2026-03-01"],
    ["2026-01-31", 1, "month", "2026-02-28"],
    ["2026-01-31", 2, "month", "2026-03-31"],
    ["2026-05-31", -1, "quarter", "2026-02-28"],
    ["2024-02-29", 1, "year", "2025-02-28"],
    ["2024-02-29", -1, "decade", "2014-02-28"],
    ["2026-05-15 13:45:10", 0, "month", "2026-05-15"],
    ["not a date", 1, "month", "Invalid Date"],
  ] as const)("%s moved by %i %s is %s", (date, count, period, moved) => {
    expect(addPeriods(date, count, period)).toBe(moved);
  });
});
