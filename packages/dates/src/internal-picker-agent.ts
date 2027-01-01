import { agentRef, type DatesFieldHooks } from "@osechi/core/authoring";
import { flush, latest, untrack } from "solid-js";
import { isDayDisabled } from "#/src/internal-bounds.ts";
import type { CalendarSettings } from "#/src/internal-calendar-settings.ts";
import { givenDay, givenListControl } from "#/src/internal-given-controls.ts";
import { type Period, periodStart } from "#/src/internal-periods.ts";
import type {
  PickerSettings,
  QuartersSettings,
  WeeksSettings,
} from "#/src/internal-picker-settings.ts";
import type { SelectedDates } from "#/src/internal-selected-dates.ts";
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
    Pick<PickerSettings<DatePickerType>, "allowDeselect" | "allowSingleDateInRange"> & {
      readonly type: DatePickerType;
    };
  readonly period: PickedPeriod;
  readonly firstDayOfWeek: () => DayOfWeek;
  readonly held: () => SelectedDates;
  readonly isOff?: () => boolean;
  readonly isOffOnThePage: () => boolean;
  readonly hasClearButton?: () => boolean;
  readonly ask: (dates: SelectedDates) => void;
};

const lengthOfADate = "2026-04-12".length;
const dateOrItsStart = /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/;

const datesIn = ({ value }: SelectedDates): DateStringValue[] =>
  [value].flat().filter((date) => date !== null);

const isSameList = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((date, index) => date === other[index]);

function createRules({ settings, period, firstDayOfWeek, held }: AskedDates) {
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
  const startOf = (date: DateStringValue) =>
    period === "week" ? startOfWeek(date, firstDayOfWeek()) : periodStart(date, period);
  const read = (text: string): DateStringValue | null => {
    const isPicked = period === "day" || period === "week";
    if (!dateOrItsStart.test(text) || (isPicked && text.length < lengthOfADate)) return null;
    const date = `${text}-01-01`.slice(0, lengthOfADate);
    if (toDateString(date) !== date) return null;
    const start = startOf(date);
    const keptDates = datesIn(latest(held));
    if (keptDates.includes(date)) return date;
    return keptDates.find((kept) => startOf(kept) === start) ?? start;
  };
  return { isOff, read };
}

function asSelected(
  type: DatePickerType,
  dates: readonly DateStringValue[],
  allowSingleDateInRange: boolean | undefined,
): SelectedDates | null {
  switch (type) {
    case "default":
      return dates.length > 1 ? null : { type, value: dates[0] ?? null };
    case "multiple":
      return { type, value: [...new Set(dates)] };
    case "range": {
      const [start = null, end = null] = dates.toSorted();
      const isOneDay = start !== null && start === end;
      if (dates.length % 2 !== 0 || dates.length > 2) return null;
      return isOneDay && !allowSingleDateInRange ? null : { type, value: [start, end] };
    }
  }
}

export function agentOfDates(component: DatesFieldHooks["component"], asked: AskedDates) {
  const { isOff, read } = createRules(asked);
  const { settings } = asked;
  const shown = (dates: SelectedDates) =>
    dates.type === "default" ? (dates.value ?? "") : datesIn(dates);
  const readAll = (texts: readonly string[]): SelectedDates | null => {
    const dates = texts.map(read);
    if (!dates.every((date) => date !== null)) return null;
    return asSelected(settings.type, dates, settings.allowSingleDateInRange);
  };
  const held = () => datesIn(latest(asked.held));
  const canEmpty = () => {
    if (asked.hasClearButton?.()) return true;
    if (settings.type === "range") return !settings.allowSingleDateInRange;
    return !held().some(isOff) && (settings.type === "multiple" || Boolean(settings.allowDeselect));
  };
  const canPick = (dates: readonly DateStringValue[]) => {
    if (dates.length === 0) return canEmpty();
    if (settings.type !== "multiple") return !dates.some(isOff);
    const before = held();
    return (
      dates.every((date) => before.includes(date) || !isOff(date)) &&
      before.every((date) => dates.includes(date) || !isOff(date))
    );
  };
  return agentRef("dates", {
    component,
    value: () => shown(asked.held()),
    isOff: () => Boolean(asked.isOff?.()),
    reads: (texts) =>
      untrack(() => {
        const dates = readAll(texts);
        return dates && shown(dates);
      }),
    enter: (texts) =>
      untrack(() => {
        const wanted = readAll(texts);
        if (wanted === null || asked.isOffOnThePage()) return false;
        const dates = datesIn(wanted);
        const isHeld = () => isSameList(held().toSorted(), dates.toSorted());
        if (isHeld()) return true;
        if (!canPick(dates)) return false;
        asked.ask(wanted);
        flush();
        return isHeld();
      }),
  });
}
