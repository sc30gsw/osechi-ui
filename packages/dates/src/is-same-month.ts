import { periodStart } from "#/src/internal-periods.ts";
import { toDateString } from "#/src/to-date-string.ts";
import { type DateValue } from "#/src/types.ts";

/**
 * Says whether two dates are in the same month of the same year. Two values that are no dates count as the same.
 *
 * @example isSameMonth("2022-05-01", new Date(2022, 4, 31)) // true
 */
export function isSameMonth(
  date: NonNullable<DateValue>,
  comparison: NonNullable<DateValue>,
): boolean {
  return (
    periodStart(toDateString(date), "month") === periodStart(toDateString(comparison), "month")
  );
}
