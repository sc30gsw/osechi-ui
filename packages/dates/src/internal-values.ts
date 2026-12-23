import { platformTemporal } from "#/src/internal-temporal.ts";
import { type DateValue } from "#/src/types.ts";

export type PresentDate = NonNullable<DateValue> | number;

export type WrittenAs<Value, Text> = Value extends null | undefined ? Value : Text;

export const invalidDate = "Invalid Date";

function fromLocalFields(date: Date): Temporal.PlainDateTime | null {
  if (Number.isNaN(date.getTime())) return null;
  return new (platformTemporal().PlainDateTime)(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  );
}

function fromUtcFields(date: Date): Temporal.PlainDateTime | null {
  if (Number.isNaN(date.getTime())) return null;
  return platformTemporal().PlainDateTime.from(date.toISOString().slice(0, -1));
}

export function atTime(
  dateTime: Temporal.PlainDateTime,
  time: { hours: number; minutes: number; seconds: number },
): Temporal.PlainDateTime | null {
  const asUtc = new Date(`${dateStringOf(dateTime)}T00:00:00Z`);
  asUtc.setUTCHours(time.hours, time.minutes, time.seconds);
  return fromUtcFields(asUtc);
}

function fromText(text: string): Temporal.PlainDateTime | null {
  const matched =
    /^([+-]\d{6}|\d{4})(?:[-/]?(\d{1,2})(?:[-/]?(\d{1,2}))?)?(?:[T\s]+(\d{1,2})(?::?(\d{1,2})(?::?(\d{1,2})(?:[.:](\d+))?)?)?)?$/i.exec(
      text,
    );
  if (matched === null) return fromLocalFields(new Date(text));
  const [, year, month = "1", day = "1", hours = "0", minutes = "0", seconds = "0", rest = ""] =
    matched;
  const asUtc = new Date(0);
  asUtc.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
  asUtc.setUTCHours(
    Number(hours),
    Number(minutes),
    Number(seconds),
    Number(rest.slice(0, 3).padEnd(3, "0")),
  );
  return fromUtcFields(asUtc);
}

export function readDateTime(value: PresentDate): Temporal.PlainDateTime | null {
  if (typeof value === "string") return fromText(value);
  if (typeof value === "number") return fromLocalFields(new Date(value));
  if ("getTime" in value) return fromLocalFields(value);
  return platformTemporal().PlainDateTime.from(value.toString({ calendarName: "never" }));
}

export function dateStringOf(dateTime: Temporal.PlainDateTime): string {
  return dateTime.toPlainDate().toString({ calendarName: "never" });
}

export function dateTimeStringOf(dateTime: Temporal.PlainDateTime): string {
  return dateTime
    .toString({ calendarName: "never", smallestUnit: "second", roundingMode: "trunc" })
    .replace("T", " ");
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
