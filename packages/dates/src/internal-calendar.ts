import { type DateBounds } from "#/src/internal-bounds.ts";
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

const levels = ["month", "year", "decade"] as const satisfies readonly CalendarLevel[];

export function clampLevel(
  level: CalendarLevel = "month",
  minLevel: CalendarLevel = "month",
  maxLevel: CalendarLevel = "decade",
): CalendarLevel {
  const raised = Math.max(levels.indexOf(level), levels.indexOf(minLevel));
  return levels[Math.min(raised, levels.indexOf(maxLevel))];
}

const pickedAt = { month: undefined, year: "month", decade: "year" } as const;

export function hasLevelAbove(level: CalendarLevel, maxLevel?: CalendarLevel): boolean {
  return clampLevel("decade", level, maxLevel) !== level;
}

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

export type FocusTarget =
  | { readonly on: "label"; readonly column: number }
  | { readonly on: "grid" };

export function focusAfterLevel(column: number | undefined, labels: number): FocusTarget {
  return column === undefined || labels === 0
    ? { on: "grid" }
    : { on: "label", column: Math.min(column, labels - 1) };
}
