import * as fc from "fast-check";
import { expect, test, vi } from "vite-plus/test";
import {
  clampDate,
  defaultShownDate,
  isDateValid,
  isDayDisabled,
  isOutOfBounds,
} from "#/src/internal-bounds.ts";
import { periodStart } from "#/src/internal-periods.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { dates, dayNumber, writtenDay } from "#/tests/support/dates.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

const unreadable = "not a date";
const nearbyDates = fc.tuple(
  dates,
  fc.integer({ min: -800, max: 800 }),
  fc.integer({ min: -800, max: 800 }),
);

onEveryTemporal(() => {
  test("a day is enabled from the day of minDate to the day of maxDate, whatever their time", () => {
    const limits = { minDate: "2022-04-11 18:00:00", maxDate: "2022-04-20 06:00:00" };
    const days = ["2022-04-10", "2022-04-11", "2022-04-20", "2022-04-21"];
    expect(days.map((day) => isDayDisabled(day, limits))).toEqual([true, false, false, true]);
    expect(days.map((day) => isDayDisabled(day, {}))).toEqual([false, false, false, false]);
  });

  test("an excluded day is disabled inside the bounds", () => {
    const excludeDate = (date: string) => date === "2022-04-12";
    expect(isDayDisabled("2022-04-12", { excludeDate })).toBe(true);
    expect(isDayDisabled("2022-04-13", { excludeDate })).toBe(false);
  });

  test("a bound that is no date disables every day and no month, quarter or year", () => {
    expect(isDayDisabled("2022-04-12", { minDate: unreadable })).toBe(true);
    expect(isDayDisabled("2022-04-12", { maxDate: unreadable })).toBe(true);
    for (const period of ["month", "quarter", "year"] as const) {
      expect(isOutOfBounds("2022-04-01", period, { minDate: unreadable })).toBe(false);
      expect(isOutOfBounds("2022-04-01", period, { maxDate: unreadable })).toBe(false);
    }
  });

  test("a month, quarter or year is disabled only when all of it is outside the bounds", async (context) => {
    await assertProperty(
      context,
      fc.property(
        nearbyDates,
        fc.constantFrom("month", "quarter", "year"),
        ([date, before, after], period) => {
          const bounds = {
            minDate: writtenDay(dayNumber(date) + before),
            maxDate: writtenDay(dayNumber(date) + after),
          };
          const start = periodStart(date, period);
          const length = { month: 27, quarter: 88, year: 364 }[period];
          const days = Array.from({ length: length + 5 }, (_, day) =>
            writtenDay(dayNumber(start) + day),
          ).filter((day) => periodStart(day, period) === start);

          expect(isOutOfBounds(start, period, bounds)).toBe(
            days.every((day) => day < bounds.minDate) || days.every((day) => day > bounds.maxDate),
          );
        },
      ),
    );
  });

  test("a date is valid when it can be read and is inside the bounds", () => {
    const bounds = { minDate: "2022-04-11", maxDate: "2025-04-11" };
    expect(isDateValid("2023-04-11", bounds)).toBe(true);
    expect(isDateValid("2023-04-11", { maxDate: null })).toBe(true);
    expect(isDateValid("2025-04-11 23:59:59", bounds)).toBe(true);
    expect(isDateValid("2021-04-11", bounds)).toBe(false);
    expect(isDateValid("2028-04-11", bounds)).toBe(false);
    expect(isDateValid("Invalid Date", {})).toBe(false);
    expect(isDateValid(null, {})).toBe(false);
  });

  test("clamping keeps a moment inside the bounds and gives the bound it passes", () => {
    const bounds = { minDate: "2022-04-11 10:00:00", maxDate: "2022-04-20" };
    expect(clampDate("2022-04-15 12:00:00", {})).toBe("2022-04-15 12:00:00");
    expect(clampDate("2022-04-15", bounds)).toBe("2022-04-15 00:00:00");
    expect(clampDate("2022-04-11 09:59:59", bounds)).toBe("2022-04-11 10:00:00");
    expect(clampDate("2022-04-20 00:00:01", bounds)).toBe("2022-04-20 00:00:00");
    expect(clampDate("2022-04-15", { minDate: "2023-01-01" })).toBe("2023-01-01 00:00:00");
    expect(clampDate(unreadable, bounds)).toBe("Invalid Date");
  });

  test("a midnight that a change of the clocks skips is kept", () => {
    vi.stubEnv("TZ", "Asia/Tokyo");
    try {
      expect(new Date(1948, 4, 2).getHours()).toBe(1);
      expect(clampDate("1948-05-02", {})).toBe("1948-05-02 00:00:00");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  test("the date shown first is today, or the bound that today is beyond", () => {
    expect(defaultShownDate("2022-05-17", {})).toBe("2022-05-17");
    expect(defaultShownDate("2022-05-17", { minDate: "2024-01-01" })).toBe("2024-01-01");
    expect(defaultShownDate("2022-05-17", { maxDate: "2020-01-01" })).toBe("2020-01-01");
    expect(defaultShownDate("2022-05-17 10:00:00", { maxDate: "2022-05-17" })).toBe("2022-05-17");
  });
});
