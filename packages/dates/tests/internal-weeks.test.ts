import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { endOfWeek, isWeekend, monthWeeks, startOfWeek, weekNumber } from "#/src/internal-weeks.ts";
import { type DayOfWeek } from "#/src/types.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { dates, dayNumber, daysOfWeek, weekdayOf, writtenDay } from "#/tests/support/dates.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

const everyDayOfWeek = [0, 1, 2, 3, 4, 5, 6] as const satisfies readonly DayOfWeek[];

onEveryTemporal(() => {
  test("a week starts on Monday when no first day is given", () => {
    expect(startOfWeek("2021-02-05")).toBe("2021-02-01");
    expect(endOfWeek("2021-02-05")).toBe("2021-02-07");
  });

  test("a week starts on the first day given", () => {
    expect(everyDayOfWeek.map((first) => startOfWeek("2022-02-15", first))).toEqual([
      "2022-02-13",
      "2022-02-14",
      "2022-02-15",
      "2022-02-09",
      "2022-02-10",
      "2022-02-11",
      "2022-02-12",
    ]);
    expect(everyDayOfWeek.map((first) => endOfWeek("2021-02-05", first))).toEqual([
      "2021-02-06",
      "2021-02-07",
      "2021-02-08",
      "2021-02-09",
      "2021-02-10",
      "2021-02-11",
      "2021-02-05",
    ]);
  });

  test("a text that is no date is in no week and no month", () => {
    expect(startOfWeek("not a date")).toBe("Invalid Date");
    expect(endOfWeek("not a date")).toBe("Invalid Date");
    expect(monthWeeks("not a date")).toEqual([]);
    expect(weekNumber(["not a date"])).toBeUndefined();
    expect(isWeekend("not a date", [0, 6])).toBe(false);
  });

  test("a month of four whole weeks has no day of another month", () => {
    const weeks = monthWeeks("2021-02-02");
    expect(weeks.map(([first]) => first)).toEqual([
      "2021-02-01",
      "2021-02-08",
      "2021-02-15",
      "2021-02-22",
    ]);
    expect(weeks.at(-1)?.at(-1)).toBe("2021-02-28");
  });

  test("the first and the last week run into the months beside it", () => {
    const fromMonday = monthWeeks("2021-04-02", { firstDayOfWeek: 1 });
    expect([fromMonday.length, fromMonday[0]?.[0], fromMonday.at(-1)?.at(-1)]).toEqual([
      5,
      "2021-03-29",
      "2021-05-02",
    ]);
    const fromSunday = monthWeeks("2021-04-02", { firstDayOfWeek: 0 });
    expect([fromSunday.length, fromSunday[0]?.[0], fromSunday.at(-1)?.at(-1)]).toEqual([
      5,
      "2021-03-28",
      "2021-05-01",
    ]);
  });

  test("consistent weeks are always six", () => {
    const weeks = monthWeeks("2021-02-02", { consistentWeeks: true });
    expect([weeks.length, weeks[0]?.[0], weeks.at(-1)?.at(-1)]).toEqual([
      6,
      "2021-02-01",
      "2021-03-14",
    ]);
  });

  test("the weeks of any month hold each of its days once, in rows of seven days in turn", async (context) => {
    await assertProperty(
      context,
      fc.property(dates, daysOfWeek, fc.boolean(), (date, firstDayOfWeek, consistentWeeks) => {
        const weeks = monthWeeks(date, { firstDayOfWeek, consistentWeeks });
        const days = weeks.flat();
        const month = date.slice(0, 7);
        const isInMonth = (day: string) => day.startsWith(month);

        expect(weeks.every((week) => week.length === 7)).toBe(true);
        expect(weekdayOf(days[0])).toBe(firstDayOfWeek);
        expect(days).toEqual(days.map((_, index) => writtenDay(dayNumber(days[0]) + index)));
        expect(weeks[0].some(isInMonth)).toBe(true);
        expect(isInMonth(writtenDay(dayNumber(days[0]) - 1))).toBe(false);
        expect(isInMonth(writtenDay(dayNumber(days[days.length - 1]) + 1))).toBe(false);
        expect(consistentWeeks ? weeks.length === 6 : weeks.at(-1)?.some(isInMonth)).toBe(true);
      }),
    );
  });

  test("a row is numbered by the ISO week of its Monday", () => {
    const week = (first: string) =>
      Array.from({ length: 7 }, (_, day) => writtenDay(dayNumber(first) + day));
    expect(weekNumber(week("2023-01-02"))).toBe(1);
    expect(weekNumber(week("2022-12-26"))).toBe(52);
    expect(weekNumber(week("2023-06-12"))).toBe(24);
    expect(weekNumber(week("2020-12-27"))).toBe(53);
    expect(weekNumber(week("2024-12-29"))).toBe(1);
  });

  test("a day is on the weekend when its day of the week is one of those given", async (context) => {
    await assertProperty(
      context,
      fc.property(dates, fc.uniqueArray(daysOfWeek), (date, weekendDays) => {
        expect(isWeekend(date, weekendDays)).toBe(
          weekendDays.map(Number).includes(weekdayOf(date)),
        );
      }),
    );
  });
});
