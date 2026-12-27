import { stableClass } from "@osechi/core/authoring";
import type {
  MonthPart,
  MonthsListPart,
  QuartersListPart,
  YearsPart,
} from "#/src/internal-carrier-contexts.tsx";
import type { PickerPresetPart } from "#/src/internal-picker-settings.ts";

export const yearsParts = [
  "root",
  "levelsGroup",
  "calendarHeader",
  "calendarHeaderControl",
  "calendarHeaderControlIcon",
  "calendarHeaderLevel",
  "calendarHeaderSelect",
  "yearsList",
  "yearsListRow",
  "yearsListCell",
  "yearsListControl",
  "presetsList",
  "presetButton",
] as const satisfies readonly ("root" | YearsPart | PickerPresetPart)[];

export const monthsParts = [
  "monthsList",
  "monthsListRow",
  "monthsListCell",
  "monthsListControl",
] as const satisfies readonly MonthsListPart[];

export const quartersParts = [
  "quartersList",
  "quartersListRow",
  "quartersListCell",
  "quartersListControl",
] as const satisfies readonly QuartersListPart[];

export const daysParts = [
  "month",
  "weekdaysRow",
  "weekday",
  "monthThead",
  "monthTbody",
  "monthRow",
  "monthCell",
  "weekNumber",
  "weekControl",
  "day",
] as const satisfies readonly MonthPart[];

export function pickerClasses<Part extends string>(
  component: string,
  parts: readonly Part[],
): Record<Part, string> {
  return Object.fromEntries(parts.map((part) => [part, stableClass(component, part)])) as Record<
    Part,
    string
  >;
}
