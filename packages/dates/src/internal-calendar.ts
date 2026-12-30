import { type DateBounds } from "#/src/internal-bounds.ts";
import { clampLevel, hasLevelAbove } from "#/src/internal-calendar-levels.ts";
import {
  jumpedDate,
  type ShownPages,
  type Turn,
  turnedDate,
  type YearJump,
} from "#/src/internal-pages.ts";
import type { CalendarLevel, DateStringValue } from "#/src/types.ts";

export type CalendarPage = { readonly level: CalendarLevel; readonly date: DateStringValue };

export type CalendarRules = DateBounds &
  Omit<ShownPages, "date"> & {
    readonly minLevel?: CalendarLevel;
    readonly maxLevel?: CalendarLevel;
  };

export type CalendarEvent =
  | { readonly kind: "rise" }
  | { readonly kind: "pick"; readonly date: DateStringValue }
  | { readonly kind: "turn"; readonly to: Turn }
  | YearJump;

export type CalendarRequest = {
  readonly level?: CalendarLevel;
  readonly date?: DateStringValue;
  readonly turned?: { readonly to: Turn; readonly period: CalendarLevel };
  readonly picked?: "month" | "year";
};

const pickedAt = { month: undefined, year: "month", decade: "year" } as const;

const pagesFrom = (date: DateStringValue, rules: CalendarRules) => ({
  date,
  numberOfColumns: rules.numberOfColumns,
  columnsToScroll: rules.columnsToScroll,
  minDate: rules.minDate,
  maxDate: rules.maxDate,
});

export function calendarAfter(
  page: CalendarPage,
  event: CalendarEvent,
  rules: CalendarRules,
): CalendarRequest {
  const levelOf = (level: CalendarLevel) => {
    const asked = clampLevel(level, rules.minLevel, rules.maxLevel);
    return asked === page.level ? undefined : asked;
  };
  switch (event.kind) {
    case "rise":
      return hasLevelAbove(page.level, rules.maxLevel)
        ? { level: page.level === "month" ? "year" : "decade" }
        : {};
    case "pick": {
      const level = levelOf(pickedAt[page.level] ?? page.level);
      const isShown = level === undefined || event.date === page.date;
      return { level, date: isShown ? undefined : event.date, picked: pickedAt[page.level] };
    }
    case "turn":
      return {
        date: turnedDate(event.to, pagesFrom(page.date, rules), page.level),
        turned: { to: event.to, period: page.level },
      };
    case "jump": {
      const date = jumpedDate(pagesFrom(page.date, rules), event);
      return date === undefined ? {} : { date, turned: { to: event.to, period: event.period } };
    }
  }
}
