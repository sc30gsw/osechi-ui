import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { clampLevel } from "#/src/internal-calendar-levels.ts";
import { isTurnDisabled, pageDates, turnedDate } from "#/src/internal-pages.ts";
import type { CalendarLevel } from "#/src/types.ts";
import { addPeriods, isSamePeriod, periodStart } from "#/src/internal-periods.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { dates, dayNumber, writtenDay } from "#/tests/support/dates.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

const levels = ["month", "year", "decade"] as const satisfies readonly CalendarLevel[];
const daysPerPage = { month: 30, year: 365, decade: 3652 };

onEveryTemporal(() => {
  test("a level stays between the lowest and the highest, from month to decade when not given", () => {
    expect(clampLevel()).toBe("month");
    expect(clampLevel("month", "month", "decade")).toBe("month");
    expect(clampLevel("decade", undefined, "month")).toBe("month");
    expect(clampLevel(undefined, "year", "decade")).toBe("year");
    expect(clampLevel("decade", "month", "year")).toBe("year");
    expect(clampLevel("month", "decade")).toBe("decade");
    expect(clampLevel("decade")).toBe("decade");
  });

  test("the pages shown follow the date by one month, year or decade a column", () => {
    const date = "2024-01-31";
    expect(pageDates(date, "month")).toEqual([date]);
    expect(pageDates(date, "month", 3)).toEqual(["2024-01-31", "2024-02-29", "2024-03-31"]);
    expect(pageDates(date, "year", 2)[1]).toBe("2025-01-31");
    expect(pageDates(date, "decade", 2)[1]).toBe("2034-01-31");
  });

  test("a turn moves by columnsToScroll, or by the columns shown", () => {
    const date = "2024-01-31";
    expect(turnedDate("next", { date }, "month")).toBe("2024-02-29");
    expect(turnedDate("previous", { date }, "month")).toBe("2023-12-31");
    expect(turnedDate("next", { date, numberOfColumns: 3 }, "month")).toBe("2024-04-30");
    expect(turnedDate("next", { date, numberOfColumns: 3, columnsToScroll: 1 }, "month")).toBe(
      "2024-02-29",
    );
    expect(turnedDate("previous", { date, columnsToScroll: 2 }, "year")).toBe("2022-01-31");
    expect(turnedDate("next", { date }, "decade")).toBe("2034-01-31");
  });

  test("a turn is refused when no day beyond the pages shown is inside the bound", async (context) => {
    await assertProperty(
      context,
      fc.property(
        dates,
        fc.constantFrom(...levels),
        fc.integer({ min: 1, max: 3 }),
        fc.integer({ min: -30, max: 40 }),
        (date, level, numberOfColumns, tenths) => {
          const bound = writtenDay(
            dayNumber(date) + Math.round((tenths * daysPerPage[level]) / 10),
          );
          const pages = { date, numberOfColumns };
          const first = periodStart(date, level);
          const afterTheLast = addPeriods(first, numberOfColumns, level);

          expect(isTurnDisabled("previous", { ...pages, minDate: bound }, level)).toBe(
            first <= bound,
          );
          expect(isTurnDisabled("next", { ...pages, maxDate: bound }, level)).toBe(
            afterTheLast > bound,
          );
        },
      ),
    );
  });

  test("a turn is free with no bound and refused with a bound that is no date", () => {
    const date = "2024-01-31";
    expect(isTurnDisabled("previous", { date, maxDate: "2000-01-01" }, "month")).toBe(false);
    expect(isTurnDisabled("next", { date, minDate: "2050-01-01" }, "month")).toBe(false);
    expect(isTurnDisabled("previous", { date, minDate: "not a date" }, "month")).toBe(true);
    expect(isTurnDisabled("next", { date, maxDate: "not a date" }, "month")).toBe(true);
  });

  test("turning on and back shows the same page", async (context) => {
    await assertProperty(
      context,
      fc.property(
        dates,
        fc.constantFrom(...levels),
        fc.integer({ min: 1, max: 5 }),
        (date, level, columnsToScroll) => {
          const next = turnedDate("next", { date, columnsToScroll }, level);
          const back = turnedDate("previous", { date: next, columnsToScroll }, level);
          expect(isSamePeriod(back, date, level)).toBe(true);
        },
      ),
    );
  });
});
