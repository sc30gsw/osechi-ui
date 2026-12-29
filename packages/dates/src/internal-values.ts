import {
  dateTimeAt,
  daysOfACycle,
  epochMillisecondsOf,
  localTimeZone,
  moved,
  platformTemporal,
  utc,
  yearsOfACycle,
} from "#/src/internal-temporal.ts";
import { type DateValue } from "#/src/types.ts";

export type PresentDate = NonNullable<DateValue> | number;

export type WrittenAs<Value, Text> = Value extends null | undefined ? Value : Text;

export const invalidDate = "Invalid Date";

const millisecondsOfADay = 86_400_000;

export function atTime(
  dateTime: Temporal.PlainDateTime,
  time: { hours: number; minutes: number; seconds: number },
): Temporal.PlainDateTime | null {
  const day = Math.floor(epochMillisecondsOf(dateTime, utc) / millisecondsOfADay);
  const seconds =
    Math.trunc(time.hours) * 3600 + Math.trunc(time.minutes) * 60 + Math.trunc(time.seconds);
  return dateTimeAt(day * millisecondsOfADay + seconds * 1000, utc);
}

const lengthOfANearYear = 4;

const inNumbers =
  /^([+-]\d{6}|\d{4})[-/]?(\d{1,2})?[-/]?(\d{1,2})?[T\s]*(\d{1,2})?:?(\d{1,2})?:?(\d{1,2})?[.:]?(\d+)?$/i;

export const isReadByItsNumbers = (text: string) => inNumbers.test(text);

function fromText(text: string): Temporal.PlainDateTime | null {
  const matched = inNumbers.exec(text);
  if (matched === null) return dateTimeAt(Date.parse(text), localTimeZone());
  const [, year, month = "1", day = "1", hours = "0", minutes = "0", seconds = "0", rest = ""] =
    matched;
  const later =
    year.length === lengthOfANearYear
      ? (start: Temporal.PlainDateTime, duration: Temporal.DurationLike) => start.add(duration)
      : moved;
  const cycles = Math.floor((Number(year) - 2000) / yearsOfACycle);
  const firstOfTheMonth = new (platformTemporal().PlainDateTime)(
    Number(year) - cycles * yearsOfACycle,
    1,
    1,
  ).add({ months: Number(month) - 1 });
  const midnight = later(firstOfTheMonth, { days: cycles * daysOfACycle + Number(day) - 1 });
  if (midnight === null) return null;
  return later(midnight, {
    hours: Number(hours),
    minutes: Number(minutes),
    seconds: Number(seconds),
    milliseconds: Number(rest.slice(0, 3).padEnd(3, "0")),
  });
}

export function readDateTime(value: PresentDate): Temporal.PlainDateTime | null {
  if (typeof value === "string") return fromText(value);
  if (typeof value === "number") return dateTimeAt(value, localTimeZone());
  if ("getTime" in value) return dateTimeAt(value.getTime(), localTimeZone());
  return platformTemporal().PlainDateTime.from(value.toString({ calendarName: "never" }));
}

export function dateStringOf(dateTime: Temporal.PlainDateTime): string {
  return dateTime.toPlainDate().toString();
}

export function dateTimeStringOf(dateTime: Temporal.PlainDateTime): string {
  return dateTime.toString({ smallestUnit: "second", roundingMode: "trunc" }).replace("T", " ");
}

export function writeDate<Value extends PresentDate | null | undefined>(
  value: Value,
  write: (dateTime: Temporal.PlainDateTime) => string,
): WrittenAs<Value, string>;
export function writeDate(
  value: PresentDate | null | undefined,
  write: (dateTime: Temporal.PlainDateTime) => string,
): string | null | undefined {
  if (value === null || value === undefined || value === "") return value;
  const dateTime = readDateTime(value);
  return dateTime === null ? invalidDate : write(dateTime);
}

export function compareDates(one: PresentDate, other: PresentDate): number {
  const first = readDateTime(one);
  const second = readDateTime(other);
  if (first === null || second === null) return Number.NaN;
  return platformTemporal().PlainDateTime.compare(first, second);
}
