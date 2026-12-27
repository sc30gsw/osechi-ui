import { clampDate } from "#/src/clamp-date.ts";
import { comparePeriods, type DateBounds } from "#/src/internal-bounds.ts";
import {
  clampLevel,
  pagesPerTurn,
  type ShownPages,
  type Turn,
  turnedDate,
} from "#/src/internal-pages.ts";
import { toDateString } from "#/src/to-date-string.ts";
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
  | { readonly kind: "jump"; readonly to: Turn; readonly period: "year" | "decade" };

type Jump = Extract<CalendarEvent, { kind: "jump" }>;

export const isHeld = (event: KeyboardEvent) => event.ctrlKey || event.metaKey;

export function jumpOf(event: KeyboardEvent): Jump | undefined {
  if (!isHeld(event) || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return undefined;
  return {
    kind: "jump",
    to: event.key === "ArrowUp" ? "previous" : "next",
    period: event.shiftKey ? "decade" : "year",
  };
}

type CalendarRequest = {
  readonly level?: CalendarLevel;
  readonly date?: DateStringValue;
  readonly turned?: { readonly to: Turn; readonly period: CalendarLevel };
  readonly picked?: "month" | "year";
};

const pickedAt = { month: undefined, year: "month", decade: "year" } as const;

export function hasLevelAbove(level: CalendarLevel, maxLevel?: CalendarLevel): boolean {
  return clampLevel("decade", level, maxLevel) !== level;
}

function pagesFrom(date: DateStringValue, rules: CalendarRules): ShownPages {
  return {
    date,
    numberOfColumns: rules.numberOfColumns,
    columnsToScroll: rules.columnsToScroll,
  };
}

export function jumpedDate(
  date: DateStringValue,
  to: Turn,
  period: "year" | "decade",
  rules: CalendarRules,
): DateStringValue | undefined {
  const turned = turnedDate(to, pagesFrom(date, rules), period);
  const landed = toDateString(clampDate(rules.minDate, rules.maxDate, turned));
  return comparePeriods(landed, date, "month") * pagesPerTurn[to] > 0 ? landed : undefined;
}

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
    case "pick":
      return {
        level: levelOf(pickedAt[page.level] ?? page.level),
        date: event.date === page.date ? undefined : event.date,
        picked: pickedAt[page.level],
      };
    case "turn":
      return {
        date: turnedDate(event.to, pagesFrom(page.date, rules), page.level),
        turned: { to: event.to, period: page.level },
      };
    case "jump": {
      const date = jumpedDate(page.date, event.to, event.period, rules);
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
