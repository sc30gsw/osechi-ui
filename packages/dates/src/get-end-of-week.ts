import { endOfWeek } from "#/src/internal-weeks.ts";
import { type DateStringValue, type DayOfWeek } from "#/src/types.ts";

/**
 * Gives the last day of the week that holds a date, as `YYYY-MM-DD`. The week starts on Monday (`1`) unless `firstDayOfWeek` says otherwise.
 *
 * @example getEndOfWeek("2022-05-19") // "2022-05-22"
 */
export function getEndOfWeek(date: DateStringValue, firstDayOfWeek?: DayOfWeek): DateStringValue {
  return endOfWeek(date, firstDayOfWeek);
}
