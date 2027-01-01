import type { JSX } from "@solidjs/web";
import type { CalendarSettings } from "#/src/internal-calendar-settings.ts";
import type { GetWeekControlProps } from "#/src/internal-day-picker.tsx";
import type { GetDateListControlProps } from "#/src/internal-date-list.tsx";
import type {
  CalendarLevel,
  DateLabelFormat,
  DatePickerType,
  DatePickerValue,
  DateStringValue,
} from "#/src/types.ts";

/** A value that one press picks, shown beside a picker of the same type. */
export type PickerPreset<Type extends DatePickerType = "default"> = {
  /** What the picker then holds, each date as `YYYY-MM-DD`, or as `YYYY-MM-DD HH:mm:ss` in an input with `withTime`. `WeekPicker` and `QuarterPicker` hold the first day of its week or quarter. */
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
  /** What to show: the months or quarters of a year, or the years of a decade. Giving it makes the level controlled: a press then only calls `onLevelChange`. */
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

export type WeeksSettings = Omit<CalendarSettings, "withWeekNumbers"> & {
  /** Gives the button of each week its props, such as `disabled` or `aria-label`, from the first day of the week as `YYYY-MM-DD`. They win over the props of the selection, but a week whose days are all out of bounds or excluded stays disabled. Without `aria-label` a week is named by its number and its first and last day. */
  getWeekControlProps?: GetWeekControlProps;
};

export type QuartersSettings = Omit<
  MonthsSettings,
  | "enableKeyboardNavigation"
  | "getMonthControlProps"
  | "monthsListFormat"
  | "onMonthMouseEnter"
  | "onMonthSelect"
  | "onNextYear"
  | "onPreviousYear"
> & {
  /** Called with the new date when the quarters turn onward. */
  onNextYear?: (date: DateStringValue) => void;
  /** Called with the new date when the quarters turn back. */
  onPreviousYear?: (date: DateStringValue) => void;
  /** Writes the label of each quarter: format tokens, or a function that gets the first day of the quarter as `YYYY-MM-DD`. */
  quartersListFormat?: DateLabelFormat<JSX.Element>;
  /** Gives the `PickerControl` of a quarter its props, such as `disabled`, from the first day of the quarter as `YYYY-MM-DD`. They win over the props of the selection, and `disabled` over the bounds. */
  getQuarterControlProps?: GetDateListControlProps;
  /** Called with the first day of the quarter that is pressed, as `YYYY-MM-DD`, after `onChange`. */
  onQuarterSelect?: (date: DateStringValue) => void;
  /** Called when the pointer enters a quarter, with its first day. */
  onQuarterMouseEnter?: (event: MouseEvent, date: DateStringValue) => void;
};

export const quarterSettings = [
  "quartersListFormat",
  "getQuarterControlProps",
  "onQuarterSelect",
  "onQuarterMouseEnter",
] as const satisfies readonly (keyof QuartersSettings)[];

export const weekSettings = [
  "getWeekControlProps",
] as const satisfies readonly (keyof WeeksSettings)[];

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
