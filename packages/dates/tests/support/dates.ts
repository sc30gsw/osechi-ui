import * as fc from "fast-check";
import { type DayOfWeek } from "#/src/types.ts";

const dayInMilliseconds = 86_400_000;

export function writtenDay(daysSince1970: number): string {
  return new Date(daysSince1970 * dayInMilliseconds).toISOString().slice(0, 10);
}

export function dayNumber(date: string): number {
  return Date.parse(`${date}T00:00:00Z`) / dayInMilliseconds;
}

export function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

export const dates = fc
  .integer({ min: dayNumber("1000-01-01"), max: dayNumber("9900-01-01") })
  .map(writtenDay);

export const daysOfWeek = fc.constantFrom<DayOfWeek[]>(0, 1, 2, 3, 4, 5, 6);
