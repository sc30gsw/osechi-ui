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

const datesIn = (dates: SelectedDates): DateStringValue[] =>
  [dates.value].flat().filter((date) => date !== null);

const isSameList = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((date, index) => date === other[index]);

function createRules(asked: AskedDates) {
  const controlsOf = {
    month: () => asked.settings.getMonthControlProps,
    quarter: () => asked.settings.getQuarterControlProps,
    year: () => asked.settings.getYearControlProps,
  } as const;
  const isOff = (date: DateStringValue) => {
    const bounds = {
      minDate: toDateString(asked.settings.minDate),
      maxDate: toDateString(asked.settings.maxDate),
    };
    const isDayOff = (day: DateStringValue) =>
      isDayDisabled(day, { ...bounds, excludeDate: asked.settings.excludeDate });
    if (asked.period === "day") {
      const day = givenDay(date, isDayOff(date), asked.settings.getDayProps);
      return Boolean(day.disabled || day.hidden);
    }
    if (asked.period === "week") {
      return (
        Boolean(asked.settings.getWeekControlProps?.(date)?.disabled) ||
        weekFrom(date, asked.firstDayOfWeek()).every(isDayOff)
      );
    }
    return Boolean(
      givenListControl(date, asked.period, bounds, controlsOf[asked.period]()).disabled,
    );
  };
  const startOf = (date: DateStringValue) =>
    asked.period === "week"
      ? startOfWeek(date, asked.firstDayOfWeek())
      : periodStart(date, asked.period);
  const read = (text: string): DateStringValue | null => {
    const isPicked = asked.period === "day" || asked.period === "week";
    if (!dateOrItsStart.test(text) || (isPicked && text.length < lengthOfADate)) return null;
    const date = `${text}-01-01`.slice(0, lengthOfADate);
    if (toDateString(date) !== date) return null;
    const start = startOf(date);
    const keptDates = datesIn(latest(asked.held));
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
  const shown = (dates: SelectedDates) =>
    dates.type === "default" ? (dates.value ?? "") : datesIn(dates);
  const readAll = (texts: readonly string[]): SelectedDates | null => {
    const dates = texts.map(read);
    if (!dates.every((date) => date !== null)) return null;
    return asSelected(asked.settings.type, dates, asked.settings.allowSingleDateInRange);
  };
  const held = () => datesIn(latest(asked.held));
  const canEmpty = () => {
    if (asked.hasClearButton?.()) return true;
    if (asked.settings.type === "range") return !asked.settings.allowSingleDateInRange;
    return (
      !held().some(isOff) &&
      (asked.settings.type === "multiple" || Boolean(asked.settings.allowDeselect))
    );
  };
  const canPick = (dates: readonly DateStringValue[]) => {
    if (dates.length === 0) return canEmpty();
    if (asked.settings.type !== "multiple") return !dates.some(isOff);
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
