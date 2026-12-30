import type { CalendarLevel } from "#/src/types.ts";

const levels = ["month", "year", "decade"] as const satisfies readonly CalendarLevel[];

export function clampLevel(
  level: CalendarLevel = "month",
  minLevel: CalendarLevel = "month",
  maxLevel: CalendarLevel = "decade",
): CalendarLevel {
  const raised = Math.max(levels.indexOf(level), levels.indexOf(minLevel));
  return levels[Math.min(raised, levels.indexOf(maxLevel))];
}

export function hasLevelAbove(level: CalendarLevel, maxLevel?: CalendarLevel): boolean {
  return clampLevel("decade", level, maxLevel) !== level;
}

export type FocusTarget =
  | { readonly on: "label"; readonly column: number }
  | { readonly on: "grid" };

export function focusAfterLevel(column: number | undefined, labels: number): FocusTarget {
  return column === undefined || labels === 0
    ? { on: "grid" }
    : { on: "label", column: Math.min(column, labels - 1) };
}
