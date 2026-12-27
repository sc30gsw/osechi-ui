import { startOfWeek } from "#/src/internal-weeks.ts";
import { type DateStringValue, type DayOfWeek } from "#/src/types.ts";

/**
 * Gives the first day of the week that holds a date, as `YYYY-MM-DD`. The week starts on Monday (`1`) unless `firstDayOfWeek` says otherwise.
 *
 * @example getStartOfWeek("2022-05-19") // "2022-05-16"
 */
export function getStartOfWeek(date: DateStringValue, firstDayOfWeek?: DayOfWeek): DateStringValue {
  return startOfWeek(date, firstDayOfWeek);
}
