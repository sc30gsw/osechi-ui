import { clampDate } from "#/src/clamp-date.ts";
import { comparePeriods, type DateBounds } from "#/src/internal-bounds.ts";
import { addPeriods } from "#/src/internal-periods.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { CalendarLevel, DateStringValue } from "#/src/types.ts";

const levels = ["month", "year", "decade"] as const satisfies readonly CalendarLevel[];

export const pagesPerTurn = { previous: -1, next: 1 } as const;

export type Turn = keyof typeof pagesPerTurn;

export type YearJump = {
  readonly kind: "jump";
  readonly to: Turn;
  readonly period: "year" | "decade";
};

export type ShownPages = {
  readonly date: DateStringValue;
  readonly numberOfColumns?: number;
  readonly columnsToScroll?: number;
};

export function clampLevel(
  level: CalendarLevel = "month",
  minLevel: CalendarLevel = "month",
  maxLevel: CalendarLevel = "decade",
): CalendarLevel {
  const raised = Math.max(levels.indexOf(level), levels.indexOf(minLevel));
  return levels[Math.min(raised, levels.indexOf(maxLevel))];
}

export function pageDates(
  date: DateStringValue,
  level: CalendarLevel,
  numberOfColumns = 1,
): readonly DateStringValue[] {
  return Array.from({ length: numberOfColumns }, (_, column) => addPeriods(date, column, level));
}

export function turnedDate(turn: Turn, pages: ShownPages, level: CalendarLevel): DateStringValue {
  return addPeriods(
    pages.date,
    pagesPerTurn[turn] * (pages.columnsToScroll || pages.numberOfColumns || 1),
    level,
  );
}

export function jumpedDate(
  pages: ShownPages & DateBounds,
  jump: YearJump,
): DateStringValue | undefined {
  const turned = turnedDate(jump.to, pages, jump.period);
  const landed = toDateString(clampDate(pages.minDate, pages.maxDate, turned));
  return comparePeriods(landed, pages.date, "month") * pagesPerTurn[jump.to] > 0
    ? landed
    : undefined;
}

export function isTurnDisabled(
  turn: Turn,
  pages: ShownPages & DateBounds,
  level: CalendarLevel,
): boolean {
  if (turn === "previous") {
    return !!pages.minDate && !(comparePeriods(pages.date, pages.minDate, level) > 0);
  }
  const last = addPeriods(pages.date, (pages.numberOfColumns ?? 1) - 1, level);
  return !!pages.maxDate && !(comparePeriods(last, pages.maxDate, level) < 0);
}
