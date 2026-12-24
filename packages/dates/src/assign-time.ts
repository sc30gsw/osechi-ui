import { platformTemporal } from "#/src/internal-temporal.ts";
import { numbersIn } from "#/src/internal-time.ts";
import { atTime, dateTimeStringOf, invalidDate, readDateTime } from "#/src/internal-values.ts";
import { type DateStringValue, type DateTimeStringValue } from "#/src/types.ts";

/**
 * Puts a time on a date and writes both as `YYYY-MM-DD HH:mm:ss`. `null` stands for today, and `""` keeps the time the date has, or the time it is now for today. Hours, minutes and seconds past their end move into the next day, hour or minute. The time needs its hours and minutes, and an empty part counts as zero. A date or a time that cannot be read gives `"Invalid Date"`.
 *
 * @example assignTime("2021-09-13 08:00:00", "12:30") // "2021-09-13 12:30:00"
 */
export function assignTime(
  dateValue: DateStringValue | null,
  timeString: string,
): DateTimeStringValue {
  const dateTime = dateValue ? readDateTime(dateValue) : platformTemporal().Now.plainDateTimeISO();
  if (dateTime === null) return invalidDate;
  if (timeString === "") return dateTimeStringOf(dateTime);
  const [hours = NaN, minutes = NaN, seconds = 0] = numbersIn(timeString);
  const assigned = atTime(dateTime, { hours, minutes, seconds });
  return assigned === null ? invalidDate : dateTimeStringOf(assigned);
}
