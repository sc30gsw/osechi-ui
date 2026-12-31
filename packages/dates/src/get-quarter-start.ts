import { periodStart } from "#/src/internal-periods.ts";
import { toDateString } from "#/src/to-date-string.ts";
import { type DateStringValue, type DateValue } from "#/src/types.ts";

/**
 * Gives the first day of the quarter that holds a date, as `YYYY-MM-DD`.
 *
 * @example getQuarterStart("2022-05-17") // "2022-04-01"
 */
export function getQuarterStart(date: NonNullable<DateValue>): DateStringValue {
  return periodStart(toDateString(date), "quarter");
}
