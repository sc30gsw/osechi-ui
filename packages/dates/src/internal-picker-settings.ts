import type { JSX } from "@solidjs/web";
import type { CalendarSettings } from "#/src/internal-calendar-settings.ts";
import type {
  CalendarLevel,
  DatePickerType,
  DatePickerValue,
  DateStringValue,
} from "#/src/types.ts";

/** A value that one press picks, shown beside a picker of the same type. */
export type PickerPreset<Type extends DatePickerType = "default"> = {
  /** What the picker then holds, each date as `YYYY-MM-DD`. */
  value: DatePickerValue<Type, DateStringValue>;
  label: JSX.Element;
};

export type PickerSettings<Type extends DatePickerType> = {
  /** What to pick: one date, several dates or a range, `default` unless given. Another type empties the value the picker holds, or gives it `defaultValue` again. */
  type?: Type;
  /** The value. Giving it makes the picker controlled: a press then only calls `onChange`. */
  value?: DatePickerValue<Type>;
  /** The value at first while `value` is not given. */
  defaultValue?: DatePickerValue<Type>;
  /** Called with the value a press asks for, each date as `YYYY-MM-DD`, and with the empty or default value when `type` changes while `value` is not given. The first press of a range gives its start and `null`. */
  onChange?: (value: DatePickerValue<Type, DateStringValue>) => void;
  /** Lets a press on the selected date take it back. For one date only. */
  allowDeselect?: Type extends "default" ? boolean : never;
  /** Lets a range start and end on the same date. Without it a second press on the start takes it back. For a range only. */
  allowSingleDateInRange?: Type extends "range" ? boolean : never;
  /** Values to pick with one press, listed beside the calendar. Tab reaches one of them, and ArrowUp and ArrowDown the others. */
  presets?: readonly PickerPreset<Type>[];
};

type LevelOfMonths = Exclude<CalendarLevel, "month">;

export type MonthsSettings = Omit<
  CalendarSettings,
  | "excludeDate"
  | "firstDayOfWeek"
  | "getDayAriaLabel"
  | "getDayProps"
  | "hideOutsideDates"
  | "hideWeekdays"
  | "highlightToday"
  | "renderDay"
  | "static"
  | "weekdayFormat"
  | "weekendDays"
  | "withWeekNumbers"
  | "minLevel"
  | "monthLabelFormat"
  | "onNextMonth"
  | "onPreviousMonth"
  | "level"
  | "defaultLevel"
  | "maxLevel"
  | "onLevelChange"
> & {
  /** What to show: the months of a year or the years of a decade. Giving it makes the level controlled: a press then only calls `onLevelChange`. */
  level?: LevelOfMonths;
  /** What to show at first while `level` is not given, `year` unless given. */
  defaultLevel?: LevelOfMonths;
  /** The highest level a press reaches. At `year` the label is no button. */
  maxLevel?: LevelOfMonths;
  /** Called with the level to show when the label, a year or a preset is pressed. */
  onLevelChange?: (level: LevelOfMonths) => void;
};

export type YearsSettings = Omit<
  MonthsSettings,
  | "getMonthControlProps"
  | "level"
  | "defaultLevel"
  | "maxLevel"
  | "monthsListFormat"
  | "onLevelChange"
  | "onMonthMouseEnter"
  | "onMonthSelect"
  | "onNextYear"
  | "onPreviousYear"
  | "withNativeLevelSelect"
  | "yearLabelFormat"
  | "yearsSelectRange"
>;

export type PickerPresetPart = "presetsList" | "presetButton";

export const pickerSettings = [
  "type",
  "value",
  "defaultValue",
  "onChange",
  "allowDeselect",
  "allowSingleDateInRange",
  "presets",
] as const satisfies readonly (keyof PickerSettings<DatePickerType>)[];
