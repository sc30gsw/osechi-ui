import {
  dateStringOf,
  type PresentDate,
  writeDate,
  type WrittenAs,
} from "#/src/internal-values.ts";
import { type DateStringValue } from "#/src/types.ts";

/**
 * Writes a date as `YYYY-MM-DD`. A `Date` and a number of milliseconds are read in the local time zone. `null`, `undefined` and `""` come back as they are, and a value that is no date gives `"Invalid Date"`.
 *
 * @example toDateString(new Date(2021, 8, 13)) // "2021-09-13"
 */
export function toDateString<Value extends PresentDate | null | undefined>(
  value: Value,
): WrittenAs<Value, DateStringValue> {
  return writeDate(value, dateStringOf);
}
