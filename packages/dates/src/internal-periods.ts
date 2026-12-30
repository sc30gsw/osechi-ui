import { dateStringOf, invalidDate, readDateTime } from "#/src/internal-values.ts";
import { type DateStringValue } from "#/src/types.ts";

export const monthsPerPeriod = { month: 1, quarter: 3, year: 12, decade: 120 } as const;

export type Period = "day" | keyof typeof monthsPerPeriod;

export function periodStart(date: DateStringValue, period: Period): DateStringValue {
  const dateTime = readDateTime(date);
  if (dateTime === null) return invalidDate;
  if (period === "day") return dateStringOf(dateTime);
  const length = monthsPerPeriod[period];
  const intoPeriod = (dateTime.year * 12 + dateTime.month - 1) % length;
  const months = intoPeriod < 0 ? intoPeriod + length : intoPeriod;
  return dateStringOf(dateTime.with({ day: 1 }).subtract({ months }));
}

export function isSamePeriod(
  one: DateStringValue,
  other: DateStringValue,
  period: Period,
): boolean {
  const start = periodStart(one, period);
  return start !== invalidDate && start === periodStart(other, period);
}

export function addPeriods(date: DateStringValue, count: number, period: Period): DateStringValue {
  const dateTime = readDateTime(date);
  if (dateTime === null) return invalidDate;
  return dateStringOf(
    dateTime.add(period === "day" ? { days: count } : { months: count * monthsPerPeriod[period] }),
  );
}

export function monthsBetween(from: DateStringValue, to: DateStringValue): number {
  const months = (date: DateStringValue) => {
    const { year, month } = readDateTime(date) ?? { year: 0, month: 0 };
    return year * 12 + month;
  };
  return months(to) - months(from);
}
