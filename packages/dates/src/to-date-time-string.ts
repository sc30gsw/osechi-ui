import {
  dateTimeStringOf,
  type PresentDate,
  writeDate,
  type WrittenAs,
} from "#/src/internal-values.ts";
import { type DateTimeStringValue } from "#/src/types.ts";

/**
 * Writes a date and time as `YYYY-MM-DD HH:mm:ss`, at midnight when the value has no time. It reads a value as `toDateString` does.
 *
 * @example toDateTimeString("2021-09-13T12:30") // "2021-09-13 12:30:00"
 */
export function toDateTimeString<Value extends PresentDate | null | undefined>(
  value: Value,
): WrittenAs<Value, DateTimeStringValue> {
  return writeDate(value, dateTimeStringOf);
}
