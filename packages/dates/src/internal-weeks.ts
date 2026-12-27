import { addPeriods, isSamePeriod, periodStart } from "#/src/internal-periods.ts";
import { dateStringOf, invalidDate, readDateTime } from "#/src/internal-values.ts";
import { type DateStringValue, type DayOfWeek } from "#/src/types.ts";

const mostWeeksInAMonth = 6;

type Week = DateStringValue[];

export function startOfWeek(date: DateStringValue, firstDayOfWeek: DayOfWeek = 1): DateStringValue {
  const dateTime = readDateTime(date);
  if (dateTime === null) return invalidDate;
  return dateStringOf(dateTime.subtract({ days: (dateTime.dayOfWeek - firstDayOfWeek + 7) % 7 }));
}

export function weekFrom(date: DateStringValue, firstDayOfWeek?: DayOfWeek): Week {
  const start = startOfWeek(date, firstDayOfWeek);
  return Array.from({ length: 7 }, (_, day) => addPeriods(start, day, "day"));
}

export function endOfWeek(date: DateStringValue, firstDayOfWeek?: DayOfWeek): DateStringValue {
  return addPeriods(startOfWeek(date, firstDayOfWeek), 6, "day");
}

export type WeekOptions = {
  readonly firstDayOfWeek?: DayOfWeek;
  readonly consistentWeeks?: boolean;
};

export function monthWeeks(month: DateStringValue, options: WeekOptions = {}): Week[] {
  const start = startOfWeek(periodStart(month, "month"), options.firstDayOfWeek);
  if (start === invalidDate) return [];
  return Array.from({ length: mostWeeksInAMonth }, (_, week) => addPeriods(start, week * 7, "day"))
    .filter(
      (first, week) => options.consistentWeeks || week === 0 || isSamePeriod(first, month, "month"),
    )
    .map((first) => weekFrom(first, options.firstDayOfWeek));
}

export function weekNumber(week: readonly DateStringValue[]): number | undefined {
  return week.map(readDateTime).find((date) => date?.dayOfWeek === 1)?.weekOfYear;
}

export function isWeekend(date: DateStringValue, weekendDays: readonly DayOfWeek[]): boolean {
  const dateTime = readDateTime(date);
  return dateTime !== null && weekendDays.some((day) => day === dateTime.dayOfWeek % 7);
}
