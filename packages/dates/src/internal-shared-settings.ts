import type { JSX } from "@solidjs/web";
import type { DayProps } from "#/src/Day.tsx";
import type { GetDateListControlProps } from "#/src/internal-date-list.tsx";
import type { DateLabelFormat, DateStringValue, DateValue, DayOfWeek } from "#/src/types.ts";

export type CalendarHeaderSettings = {
  /** The accessible name of the label, in place of its text. A screen reader may ignore it while the label is not a button. */
  levelControlAriaLabel?: string;
  /** The accessible name of the previous button. */
  previousLabel?: string;
  /** The accessible name of the next button. */
  nextLabel?: string;
  /** Replaces the arrow of the previous button. It is not mirrored from right to left. */
  previousIcon?: JSX.Element;
  /** Replaces the arrow of the next button. It is not mirrored from right to left. */
  nextIcon?: JSX.Element;
  onPrevious?: () => void;
  onNext?: () => void;
  withPrevious?: boolean;
  withNext?: boolean;
  /** The controls to show, in this order. Name each one once. One that is left out is not shown. Without this prop: previous, level, next. */
  headerControlsOrder?: readonly ("previous" | "level" | "next")[];
  /** Fills the width of the parent. */
  fullWidth?: boolean;
};

export type CalendarHeaderLevelSettings = {
  /** Called when the label is pressed, while `hasNextLevel` is on. */
  onLevelClick?: () => void;
  /** Off, the label is shown as a `<div>` in place of the `<button>`. */
  hasNextLevel?: boolean;
};

export type GivenToDay = Omit<Partial<DayProps>, "classes" | "styles" | "vars" | "tabindex"> & {
  readonly [Attribute in `data-${string}`]?: string | number | boolean;
} & {
  /** Not taken: the month decides which day Tab reaches. */
  tabindex?: never;
};

export type MonthSettings = {
  /** Renders each day as a `<div>` that takes no focus, for a month that is only shown. */
  static?: boolean;
  /** A BCP 47 language tag, over the `locale` of `DatesProvider`. */
  locale?: string;
  /** The first day of each week, over the one of `DatesProvider`. */
  firstDayOfWeek?: DayOfWeek;
  /** The days of the weekend, over those of `DatesProvider`. */
  weekendDays?: readonly DayOfWeek[];
  /** How the name of each weekday is written, `"dd"` when none is given. A function gets a date of that weekday as `YYYY-MM-DD`, never one of the current week. */
  weekdayFormat?: DateLabelFormat<JSX.Element>;
  /** Gives the props of each day, over those the month gives it: `disabled`, even `undefined`, wins over the bounds and `excludeDate`, and `hidden` wins over `hideOutsideDates` in the same way. Tab reaches the first enabled day with `selected` that is not hidden. */
  getDayProps?: (date: DateStringValue) => GivenToDay | undefined;
  /** Disables each day it gives `true` for. */
  excludeDate?: (date: DateStringValue) => boolean;
  /** Disables the days before it. */
  minDate?: DateValue;
  /** Disables the days after it. */
  maxDate?: DateValue;
  /** Replaces the number of each day, which stays where this gives nothing, `""` or `0`. */
  renderDay?: (date: DateStringValue) => JSX.Element;
  /** Hides the days of the months before and after. Their cells stay. */
  hideOutsideDates?: boolean;
  hideWeekdays?: boolean;
  /** Names each day for assistive technology. A day it gives nothing or `""` for keeps its date as its name, such as `15 April 2022` in the month's language. */
  getDayAriaLabel?: (date: DateStringValue) => string | undefined;
  /** Puts half a pixel around each day. */
  withCellSpacing?: boolean;
  /** Paints today, which the browser's clock and time zone decide after hydration and again at each midnight. */
  highlightToday?: boolean;
  /** Puts the ISO week number before each week. */
  withWeekNumbers?: boolean;
};

export const monthSettings = [
  "locale",
  "firstDayOfWeek",
  "weekendDays",
  "weekdayFormat",
  "getDayProps",
  "excludeDate",
  "minDate",
  "maxDate",
  "renderDay",
  "hideOutsideDates",
  "hideWeekdays",
  "getDayAriaLabel",
  "withCellSpacing",
  "highlightToday",
  "withWeekNumbers",
  "static",
] as const satisfies readonly (keyof MonthSettings)[];

export type YearsListSettings = {
  /** Writes the label of each year: format tokens, or a function that gets the first day of the year as `YYYY-MM-DD`. */
  yearsListFormat?: DateLabelFormat<JSX.Element>;
  /** Gives the `PickerControl` of a year its props, such as `selected`, from the first day of the year as `YYYY-MM-DD`. Its `disabled`, `undefined` too, wins over `minDate` and `maxDate`, and its `class` and `style` replace those the list gives the control. */
  getYearControlProps?: GetDateListControlProps;
};

export type QuartersListSettings = {
  /** Writes the label of each quarter: format tokens, or a function that gets the first day of the quarter as `YYYY-MM-DD`. */
  quartersListFormat?: DateLabelFormat<JSX.Element>;
  /** Gives the `PickerControl` of a quarter its props, such as `selected`, from the first day of the quarter as `YYYY-MM-DD`. Its `disabled`, `undefined` too, wins over `minDate` and `maxDate`, and its `class` and `style` replace those the list gives the control. */
  getQuarterControlProps?: GetDateListControlProps;
};

export type MonthsListSettings = {
  /** Writes the label of each month: format tokens, or a function that gets the first day of the month as `YYYY-MM-DD`. */
  monthsListFormat?: DateLabelFormat<JSX.Element>;
  /** Gives the `PickerControl` of a month its props, such as `selected`, from the first day of the month as `YYYY-MM-DD`. Its `disabled`, `undefined` too, wins over `minDate` and `maxDate`, and its `class` and `style` replace those the list gives the control. */
  getMonthControlProps?: GetDateListControlProps;
};
