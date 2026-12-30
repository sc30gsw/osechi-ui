import { createHeldValue } from "@osechi/core/authoring";
import { type Accessor, createSignal, untrack } from "solid-js";
import { clampLevel } from "#/src/internal-calendar-levels.ts";
import { type Turn, turnedDate } from "#/src/internal-pages.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { CalendarLevel, DateStringValue, DateValue } from "#/src/types.ts";

type ReadOnce<Value> = Value;

export type CreateCalendarOptions = {
  /** While it reads anything but `undefined`, the app holds the date: a step then only calls `onDateChange`. */
  date?: Accessor<DateValue | undefined>;
  /** The date at first while `date` is not given. */
  defaultDate?: ReadOnce<DateValue>;
  /** Called with a day of the page to show, as `YYYY-MM-DD`. */
  onDateChange?: (date: DateStringValue) => void;
  /** While it reads anything but `undefined`, the app holds the level: `setLevel` then only calls `onLevelChange`. */
  level?: Accessor<CalendarLevel | undefined>;
  /** The level at first while `level` is not given, `month` unless given. */
  defaultLevel?: ReadOnce<CalendarLevel>;
  /** Called with the level to show. */
  onLevelChange?: (level: CalendarLevel) => void;
};

/** What a mounted `Calendar` tells its controller. */
export type RegisteredCalendar = {
  readonly minLevel?: CalendarLevel;
  readonly maxLevel?: CalendarLevel;
  readonly numberOfColumns?: number;
  readonly columnsToScroll?: number;
  /** The date that the calendar shows while the controller has none. */
  readonly fallbackDate: DateStringValue;
};

export type CalendarController = {
  /** The date, or `null` until one is given or asked for. `getDisplayedDate` also knows the day that the calendar then shows. */
  readonly getDate: Accessor<DateStringValue | null>;
  /** The level, before the calendar brings it within `minLevel` and `maxLevel`. */
  readonly getLevel: Accessor<CalendarLevel>;
  /** The date that the calendar shows, or `null` while there is no date and no calendar on the page. */
  readonly getDisplayedDate: Accessor<DateStringValue | null>;
  /** The level that the calendar shows. */
  readonly getDisplayedLevel: Accessor<CalendarLevel>;
  /** Whether the app holds the date and takes no request for another. */
  readonly isDateReadOnly: Accessor<boolean>;
  readonly setDate: (date: NonNullable<DateValue>) => void;
  /** Asks for a level, brought within the `minLevel` and `maxLevel` of the calendar. */
  readonly setLevel: (level: CalendarLevel) => void;
  /** Turns the pages of the level shown onward. */
  readonly next: () => void;
  /** Turns the pages of the level shown back. */
  readonly previous: () => void;
  /** Goes `columnsToScroll` months on. */
  readonly nextMonth: () => void;
  /** Goes `columnsToScroll` months back. */
  readonly previousMonth: () => void;
  /** Goes `columnsToScroll` years on. */
  readonly nextYear: () => void;
  /** Goes `columnsToScroll` years back. */
  readonly previousYear: () => void;
  /** Goes `columnsToScroll` times ten years on. */
  readonly nextDecade: () => void;
  /** Goes `columnsToScroll` times ten years back. */
  readonly previousDecade: () => void;
  /** `Calendar` calls it with its settings once it is on the page, and what it returns when it leaves. An app does not. */
  readonly registerCalendar: (calendar: RegisteredCalendar) => () => void;
};

type Staged<T> = { readonly over: T; readonly value: T };

function createStagedValue<T>(options: Parameters<typeof createHeldValue<T>>[0]) {
  const [value, setValue, controlled] = createHeldValue<T>(options);
  let staged: Staged<T> | undefined;
  return {
    value,
    controlled,
    latest: () => {
      const shown = untrack(value);
      return staged?.over === shown && !untrack(controlled) ? staged.value : shown;
    },
    ask: (next: T) => {
      staged = untrack(controlled) ? undefined : { over: untrack(value), value: next };
      setValue(next);
    },
  };
}

/**
 * Holds the date and the level of a `Calendar`, so that an app can read and change them from outside.
 * Give what it returns to the `controller` prop. The calendar then ignores its own `date`,
 * `defaultDate`, `onDateChange`, `level`, `defaultLevel` and `onLevelChange`.
 *
 * A step does nothing while there is neither a date nor a calendar on the page. It ignores `minDate`
 * and `maxDate`. While the app does not hold the date, each step counts from the one before it, so
 * `next()` twice turns two pages. Where several calendars share a controller, the one mounted last
 * gives the limits of the level, the columns and the date to start from while there is none.
 *
 * ```tsx
 * const calendar = createCalendar({ defaultDate: "2026-06-15" });
 * return (
 *   <>
 *     <button onClick={calendar.nextYear}>Next year</button>
 *     <Calendar controller={calendar} />
 *   </>
 * );
 * ```
 */
export function createCalendar(options: CreateCalendarOptions = {}): CalendarController {
  const [calendars, setCalendars] = createSignal<readonly RegisteredCalendar[]>([]);
  const calendar = () => calendars().at(-1);
  const date = createStagedValue<DateStringValue | null>({
    value: () => toDateString(options.date?.()),
    defaultValue: () => toDateString(options.defaultDate),
    finalValue: null,
    onChange: (next) => next !== null && options.onDateChange?.(next),
  });
  const level = createStagedValue<CalendarLevel>({
    value: () => options.level?.(),
    defaultValue: () => options.defaultLevel,
    finalValue: "month",
    onChange: (next) => options.onLevelChange?.(next),
  });
  const clamped = (wanted: CalendarLevel) =>
    clampLevel(wanted, calendar()?.minLevel, calendar()?.maxLevel);
  const step = (to: Turn, period: CalendarLevel) => {
    const landed = untrack(() => {
      const drawn = calendar();
      const from = date.latest() || drawn?.fallbackDate;
      if (!from) return undefined;
      const { numberOfColumns, columnsToScroll } = drawn ?? {};
      return turnedDate(to, { date: from, numberOfColumns, columnsToScroll }, period);
    });
    if (landed !== undefined) date.ask(landed);
  };
  const turn = (to: Turn) =>
    step(
      to,
      untrack(() => clamped(level.latest())),
    );
  return {
    getDate: date.value,
    getLevel: level.value,
    getDisplayedDate: () => date.value() || (calendar()?.fallbackDate ?? null),
    getDisplayedLevel: () => clamped(level.value()),
    isDateReadOnly: () => date.controlled() && options.onDateChange === undefined,
    setDate: (next) => date.ask(toDateString(next)),
    setLevel: (next) => level.ask(untrack(() => clamped(next))),
    next: () => turn("next"),
    previous: () => turn("previous"),
    nextMonth: () => step("next", "month"),
    previousMonth: () => step("previous", "month"),
    nextYear: () => step("next", "year"),
    previousYear: () => step("previous", "year"),
    nextDecade: () => step("next", "decade"),
    previousDecade: () => step("previous", "decade"),
    registerCalendar: (drawn) => {
      setCalendars((others) => [...others, drawn]);
      return () => {
        setCalendars((all) => all.filter((each) => each !== drawn));
      };
    },
  };
}
