import { type Period, periodStart } from "#/src/internal-periods.ts";
import { platformTemporal } from "#/src/internal-temporal.ts";
import { readDateTime } from "#/src/internal-values.ts";
import { toDateString } from "#/src/to-date-string.ts";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import { type DateStringValue, type DateTimeStringValue } from "#/src/types.ts";

export type DateBounds = {
  readonly minDate?: DateStringValue | null;
  readonly maxDate?: DateStringValue | null;
};

function compareDates(one: DateStringValue, other: DateStringValue): number {
  const first = readDateTime(one);
  const second = readDateTime(other);
  if (first === null || second === null) return Number.NaN;
  return platformTemporal().PlainDateTime.compare(first, second);
}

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

export function clampDate(date: DateStringValue, bounds: DateBounds): DateTimeStringValue {
  if (bounds.minDate && compareDates(date, bounds.minDate) < 0) {
    return toDateTimeString(bounds.minDate);
  }
  if (bounds.maxDate && compareDates(date, bounds.maxDate) > 0) {
    return toDateTimeString(bounds.maxDate);
  }
  return toDateTimeString(date);
}

export function defaultShownDate(today: DateStringValue, bounds: DateBounds): DateStringValue {
  return toDateString(clampDate(today, bounds));
}
