import { clampDate } from "#/src/clamp-date.ts";
import { platformTemporal } from "#/src/internal-temporal.ts";
import { toDateString } from "#/src/to-date-string.ts";
import { type DateStringValue, type DateValue } from "#/src/types.ts";

type GetDefaultClampedDateInput = {
  /** The earliest date to give. */
  minDate: DateValue | undefined;
  /** The latest date to give. */
  maxDate: DateValue | undefined;
};

/**
 * Gives today as `YYYY-MM-DD`, or `minDate` when today is before it, or `maxDate` when today is after it. Today is read from the clock and the time zone of the machine that runs it, so a server and a browser can differ.
 *
 * @example getDefaultClampedDate({ minDate: "2999-01-01", maxDate: undefined }) // "2999-01-01"
 */
export function getDefaultClampedDate(input: GetDefaultClampedDateInput): DateStringValue {
  return toDateString(
    clampDate(input.minDate, input.maxDate, platformTemporal().Now.plainDateTimeISO()),
  );
}
