import { agentRef, type DatesFieldHooks } from "@osechi/core/authoring";
import { flush, untrack } from "solid-js";
import { isDayDisabled } from "#/src/internal-bounds.ts";
import type { CalendarSettings } from "#/src/internal-calendar-settings.ts";
import { givenDay, givenListControl } from "#/src/internal-given-controls.ts";
import { type Period, periodStart } from "#/src/internal-periods.ts";
import type {
  PickerSettings,
  QuartersSettings,
  WeeksSettings,
} from "#/src/internal-picker-settings.ts";
import { datesOf, inDateOrder, type SelectedDates } from "#/src/internal-selected-dates.ts";
import { startOfWeek, weekFrom } from "#/src/internal-weeks.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { DatePickerType, DateStringValue, DayOfWeek } from "#/src/types.ts";

export type PickedPeriod = Exclude<Period, "decade"> | "week";

type AskedDates = {
  readonly settings: Pick<
    CalendarSettings,
    | "excludeDate"
    | "getDayProps"
    | "getMonthControlProps"
    | "getYearControlProps"
    | "maxDate"
    | "minDate"
  > &
    Pick<QuartersSettings, "getQuarterControlProps"> &
    Pick<WeeksSettings, "getWeekControlProps"> &
    Pick<PickerSettings<DatePickerType>, "allowSingleDateInRange"> & {
      readonly type: DatePickerType;
    };
  readonly period: PickedPeriod;
  readonly firstDayOfWeek: () => DayOfWeek;
  readonly held: () => SelectedDates;
  readonly canEmpty: () => boolean;
  readonly ask: (dates: SelectedDates) => void;
};

const lengthOfADate = "2026-04-12".length;
const wholeDate = /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/;

const datesIn = ({ value }: SelectedDates): DateStringValue[] =>
  [value].flat().filter((date) => date !== null);

const isSameList = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((date, index) => date === other[index]);

function createReader({ settings, period, firstDayOfWeek }: AskedDates) {
  const controlsOf = {
    month: () => settings.getMonthControlProps,
    quarter: () => settings.getQuarterControlProps,
    year: () => settings.getYearControlProps,
  } as const;
  const isOff = (date: DateStringValue) => {
    const bounds = {
      minDate: toDateString(settings.minDate),
      maxDate: toDateString(settings.maxDate),
    };
    const isDayOff = (day: DateStringValue) =>
      isDayDisabled(day, { ...bounds, excludeDate: settings.excludeDate });
    if (period === "day") {
      const day = givenDay(date, isDayOff(date), settings.getDayProps);
      return Boolean(day.disabled || day.hidden);
    }
    if (period === "week") {
      return (
        Boolean(settings.getWeekControlProps?.(date)?.disabled) ||
        weekFrom(date, firstDayOfWeek()).every(isDayOff)
      );
    }
    return Boolean(givenListControl(date, period, bounds, controlsOf[period]()).disabled);
  };
  return (text: string): DateStringValue | null => {
    const isPicked = period === "day" || period === "week";
    if (!wholeDate.test(text) || (isPicked && text.length < lengthOfADate)) return null;
    const date = `${text}-01-01`.slice(0, lengthOfADate);
    if (toDateString(date) !== date) return null;
    const start =
      period === "week" ? startOfWeek(date, firstDayOfWeek()) : periodStart(date, period);
    return isOff(start) ? null : start;
  };
}

function asSelected(
  type: DatePickerType,
  dates: readonly DateStringValue[],
  allowSingleDateInRange: boolean | undefined,
): SelectedDates | null {
  const sorted = [...new Set(dates)].toSorted();
  switch (type) {
    case "default":
      return dates.length > 1 ? null : { type, value: dates[0] ?? null };
    case "multiple":
      return { type, value: [...new Set(dates)] };
    case "range": {
      if (dates.length === 0) return { type, value: [null, null] };
      const isOneDay = sorted.length === 1 && dates.length === 2;
      if (dates.length !== 2 || (isOneDay && !allowSingleDateInRange)) return null;
      return { type, value: [sorted[0] ?? null, sorted.at(-1) ?? null] };
    }
  }
}

/** Tells an agent which dates a picker holds, and puts in those it asks for when a person could pick them. */
export function agentOfDates(
  component: DatesFieldHooks["component"],
  asked: AskedDates,
  isOff: () => boolean,
) {
  const read = createReader(asked);
  const shown = (dates: SelectedDates) =>
    dates.type === "default" ? (dates.value ?? "") : datesIn(dates);
  const readAll = (texts: readonly string[]): SelectedDates | null => {
    const dates = texts.map(read);
    if (!dates.every((date) => date !== null)) return null;
    const { type, allowSingleDateInRange } = asked.settings;
    return asSelected(type, dates, allowSingleDateInRange);
  };
  return agentRef("dates", {
    component,
    value: () => shown(asked.held()),
    isOff,
    reads: (texts) =>
      untrack(() => {
        const dates = readAll(texts);
        return dates && shown(dates);
      }),
    enter: (texts) =>
      untrack(() => {
        const wanted = readAll(texts);
        if (wanted === null || isOff()) return false;
        const isHeld = () =>
          isSameList(datesIn(inDateOrder(asked.held())), datesIn(inDateOrder(wanted)));
        if (isHeld()) return true;
        if (datesIn(wanted).length === 0 && !asked.canEmpty()) return false;
        asked.ask(datesOf(wanted.type, wanted.value));
        flush();
        return isHeld();
      }),
  });
}
