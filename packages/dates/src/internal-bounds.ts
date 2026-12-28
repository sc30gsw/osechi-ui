import { clampDate } from "#/src/clamp-date.ts";
import { type Period, periodStart } from "#/src/internal-periods.ts";
import { compareDates, readDateTime } from "#/src/internal-values.ts";
import { toDateString } from "#/src/to-date-string.ts";
import { type DateStringValue } from "#/src/types.ts";

export type DateBounds = {
  readonly minDate?: DateStringValue | null;
  readonly maxDate?: DateStringValue | null;
};

export function comparePeriods(
  one: DateStringValue,
  other: DateStringValue,
  period: Period,
): number {
  return compareDates(periodStart(one, period), periodStart(other, period));
}

export function isOutOfBounds(date: DateStringValue, period: Period, bounds: DateBounds): boolean {
  return (
    (!!bounds.minDate && comparePeriods(date, bounds.minDate, period) < 0) ||
    (!!bounds.maxDate && comparePeriods(date, bounds.maxDate, period) > 0)
  );
}

type DayLimits = DateBounds & {
  readonly excludeDate?: (date: DateStringValue) => boolean;
};

export function isDayDisabled(date: DateStringValue, limits: DayLimits): boolean {
  if (limits.minDate && !(comparePeriods(date, limits.minDate, "day") >= 0)) return true;
  if (limits.maxDate && !(comparePeriods(date, limits.maxDate, "day") <= 0)) return true;
  return !!limits.excludeDate?.(date);
}

export function isDateValid(date: DateStringValue | null, bounds: DateBounds): boolean {
  return date !== null && readDateTime(date) !== null && !isOutOfBounds(date, "day", bounds);
}

export function defaultShownDate(today: DateStringValue, bounds: DateBounds): DateStringValue {
  return toDateString(clampDate(bounds.minDate, bounds.maxDate, today));
}
