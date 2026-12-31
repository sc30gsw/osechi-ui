import { compareDates } from "#/src/internal-values.ts";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import { type DateTimeStringValue, type DateValue } from "#/src/types.ts";

/**
 * Keeps a date from `minDate` to `maxDate`, and writes it as `YYYY-MM-DD HH:mm:ss`. A bound that is `null`, `undefined` or `""` sets no limit.
 *
 * @example clampDate("2022-04-10", "2022-04-20", "2022-04-25") // "2022-04-20 00:00:00"
 */
export function clampDate(
  minDate: DateValue | undefined,
  maxDate: DateValue | undefined,
  date: NonNullable<DateValue>,
): DateTimeStringValue {
  if (minDate && compareDates(date, minDate) < 0) return toDateTimeString(minDate);
  if (maxDate && compareDates(date, maxDate) > 0) return toDateTimeString(maxDate);
  return toDateTimeString(date);
}
