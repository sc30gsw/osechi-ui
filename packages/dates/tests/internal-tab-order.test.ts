import { expect, test } from "vite-plus/test";
import { dateInTabOrder } from "#/src/internal-tab-order.ts";
import { isDayDisabled, isOutOfBounds } from "#/src/internal-bounds.ts";
import { listRows } from "#/src/internal-lists.ts";
import { isSamePeriod } from "#/src/internal-periods.ts";
import { monthWeeks, startOfWeek } from "#/src/internal-weeks.ts";
import { onEveryTemporal } from "#/tests/support/temporals.ts";

const never = () => false;

onEveryTemporal(() => {
  test("the tab stop of a month is its selected day, else today, else its first enabled day", () => {
    const month = "2010-06-01";
    const stop = (options: Partial<Parameters<typeof dateInTabOrder>[0]>) =>
      dateInTabOrder({
        dates: monthWeeks(month).flat(),
        isDisabled: never,
        isSelected: never,
        isCurrent: (date) => isSamePeriod(date, "2010-06-20 09:30:00", "day"),
        ...options,
      });
    expect(stop({ isSelected: (date) => date === "2010-06-05" })).toBe("2010-06-05");
    expect(stop({})).toBe("2010-06-20");
    expect(stop({ isCurrent: never })).toBe("2010-05-31");
    expect(
      stop({ isCurrent: never, isDisabled: (date) => !isSamePeriod(date, month, "month") }),
    ).toBe("2010-06-01");
    expect(
      stop({
        isCurrent: never,
        isDisabled: (date) => isDayDisabled(date, { minDate: "2010-06-05" }),
      }),
    ).toBe("2010-06-05");
  });

  test("a disabled control is no tab stop, though it is selected or current", () => {
    const isDisabled = (date: string) => date === "2010-06-05" || date === "2010-06-20";
    expect(
      dateInTabOrder({
        dates: ["2010-06-04", "2010-06-05", "2010-06-20"],
        isDisabled,
        isSelected: (date) => date === "2010-06-05",
        isCurrent: (date) => date === "2010-06-20",
      }),
    ).toBe("2010-06-04");
    expect(
      dateInTabOrder({
        dates: ["2010-06-05"],
        isDisabled,
        isSelected: never,
        isCurrent: never,
      }),
    ).toBeUndefined();
  });

  test("the tab stop of the week controls is the selected week, else this week, else the first enabled", () => {
    const weeks = monthWeeks("2026-03-01");
    const stop = (today: string, selected?: string, minDate?: string) =>
      dateInTabOrder({
        dates: weeks.map(([first]) => first),
        isDisabled: (first) =>
          weeks
            .find((week) => week[0] === first)
            ?.every((day) => isDayDisabled(day, { minDate })) ?? true,
        isSelected: (first) => first === selected,
        isCurrent: (first) => first === startOfWeek(today),
      });
    expect(stop("2026-03-11", "2026-03-16")).toBe("2026-03-16");
    expect(stop("2026-03-11")).toBe("2026-03-09");
    expect(stop("2020-01-01", undefined, "2026-03-11")).toBe("2026-03-09");
    expect(stop("2020-01-01", undefined, "2030-01-01")).toBeUndefined();
  });

  test("the tab stop of a list is the selected month, quarter or year, else the current, else the first enabled", () => {
    for (const [period, current, firstEnabled] of [
      ["month", "2022-05-01", "2022-03-01"],
      ["quarter", "2022-04-01", "2022-01-01"],
      ["year", "2022-01-01", "2022-01-01"],
    ] as const) {
      const stop = (today: string, isSelected: (date: string) => boolean) =>
        dateInTabOrder({
          dates: listRows("2022-01-01", period).flat(),
          isDisabled: (date) => isOutOfBounds(date, period, { minDate: "2022-03-15" }),
          isSelected,
          isCurrent: (date) => isSamePeriod(date, today, period),
        });
      const last = listRows("2022-01-01", period).flat().at(-1);
      expect(stop("2022-05-17", (date) => date === last)).toBe(last);
      expect(stop("2022-05-17", never)).toBe(current);
      expect(stop("1990-05-17", never)).toBe(firstEnabled);
    }
  });
});
