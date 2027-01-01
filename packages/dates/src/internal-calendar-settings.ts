import { type CalendarController, createCalendar } from "#/src/create-calendar.ts";
import {
  calendarPagesSettings,
  type CalendarPagesSettings,
} from "#/src/internal-calendar-pages.tsx";
import type { CalendarLevel, DateStringValue, DateValue } from "#/src/types.ts";

export type CalendarSettings = CalendarPagesSettings & {
  /** Holds the date and the level outside, made by `createCalendar`. The calendar then ignores `date`, `defaultDate`, `onDateChange`, `level`, `defaultLevel` and `onLevelChange`. */
  controller?: CalendarController;
  /** What to show: the days of a month, the months of a year or the years of a decade. Giving it makes the level controlled: a press then only calls `onLevelChange`. */
  level?: CalendarLevel;
  /** What to show at first while `level` is not given, `month` unless given. */
  defaultLevel?: CalendarLevel;
  /** Called with the level to show when a label, a month, a year or a preset of a picker is pressed, or Y in the days. */
  onLevelChange?: (level: CalendarLevel) => void;
  /** The lowest level a press reaches. A month picked at `year` then stays there. */
  minLevel?: CalendarLevel;
  /** The highest level a press reaches. Its label is no button. */
  maxLevel?: CalendarLevel;
  /** A day of the first page shown. Giving it makes the page controlled: a turn then only calls `onDateChange`. */
  date?: DateValue;
  /** A day of the page shown at first while `date` is not given: without it today, or the nearest of `minDate` and `maxDate`. In an input, the date of the value comes first. */
  defaultDate?: DateValue;
  /** Called with a day of the page to show, as `YYYY-MM-DD`. */
  onDateChange?: (date: DateStringValue) => void;
  /** How many pages the arrows turn, `numberOfColumns` unless given. */
  columnsToScroll?: number;
  /** Called with the first day of the month that is pressed, as `YYYY-MM-DD`. */
  onMonthSelect?: (date: DateStringValue) => void;
  /** Called with the first day of the year that is pressed, as `YYYY-MM-DD`. */
  onYearSelect?: (date: DateStringValue) => void;
  /** Called when the pointer enters a month, with its first day. */
  onMonthMouseEnter?: (event: MouseEvent, date: DateStringValue) => void;
  /** Called when the pointer enters a year, with its first day. */
  onYearMouseEnter?: (event: MouseEvent, date: DateStringValue) => void;
  /** Called with the new date when the days turn onward. */
  onNextMonth?: (date: DateStringValue) => void;
  /** Called with the new date when the days turn back. */
  onPreviousMonth?: (date: DateStringValue) => void;
  /** Called with the new date when the months turn onward, or Ctrl or Cmd with ArrowDown, or Shift with PageDown, turns the page. */
  onNextYear?: (date: DateStringValue) => void;
  /** Called with the new date when the months turn back, or Ctrl or Cmd with ArrowUp, or Shift with PageUp, turns the page. */
  onPreviousYear?: (date: DateStringValue) => void;
  /** Called with the new date when the years turn onward, or Ctrl or Cmd with Shift and ArrowDown turns the page. */
  onNextDecade?: (date: DateStringValue) => void;
  /** Called with the new date when the years turn back, or Ctrl or Cmd with Shift and ArrowUp turns the page. */
  onPreviousDecade?: (date: DateStringValue) => void;
  /** While focus is in the calendar, Ctrl or Cmd with ArrowUp and ArrowDown goes `columnsToScroll` years back and on, with Shift too as many times ten years, Shift with PageUp and PageDown a year from a day, and Y shows the months. */
  enableKeyboardNavigation?: boolean;
  /** Shows a `<select>` of the months and one of the years in place of the label. */
  withNativeLevelSelect?: boolean;
  /** The first and the last year to choose from. Without it they come from `minDate` and `maxDate`, or else from 100 years ago to 50 years from now. */
  yearsSelectRange?: readonly [number, number];
};

export const calendarSettings = [
  ...calendarPagesSettings,
  "controller",
  "level",
  "defaultLevel",
  "onLevelChange",
  "minLevel",
  "maxLevel",
  "date",
  "defaultDate",
  "onDateChange",
  "columnsToScroll",
  "onMonthSelect",
  "onYearSelect",
  "onMonthMouseEnter",
  "onYearMouseEnter",
  "onNextMonth",
  "onPreviousMonth",
  "onNextYear",
  "onPreviousYear",
  "onNextDecade",
  "onPreviousDecade",
  "enableKeyboardNavigation",
  "withNativeLevelSelect",
  "yearsSelectRange",
] as const satisfies readonly (keyof CalendarSettings)[];

type HeldPage = Pick<
  CalendarSettings,
  "date" | "defaultDate" | "onDateChange" | "level" | "defaultLevel" | "onLevelChange"
>;

export function createOwnCalendar(props: HeldPage): CalendarController {
  return createCalendar({
    date: () => props.date,
    get defaultDate() {
      return props.defaultDate;
    },
    get onDateChange() {
      return props.onDateChange;
    },
    level: () => props.level,
    get defaultLevel() {
      return props.defaultLevel;
    },
    get onLevelChange() {
      return props.onLevelChange;
    },
  });
}
