import type { DateBounds } from "#/src/internal-bounds.ts";
import { isDateValid } from "#/src/internal-bounds.ts";
import { parseDateTime } from "#/src/internal-parse.ts";
import { platformTemporal } from "#/src/internal-temporal.ts";
import {
  dateStringOf,
  dateTimeStringOf,
  isReadByItsNumbers,
  type PresentDate,
  readDateTime,
} from "#/src/internal-values.ts";
import type { DateStringValue } from "#/src/types.ts";

type TypedDateOptions = DateBounds & {
  readonly format: string | undefined;
  readonly locale: string;
  readonly withTime: boolean;
  readonly parser: ((text: string) => PresentDate | null | undefined) | undefined;
};

const yearFirst =
  /^\d{4}(?:[-/](\d{1,2})(?:[-/](\d{1,2})(?:(?:T|\s+)(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?)?)?)?$/i;

function hasTheNumbersOf(dateTime: Temporal.PlainDateTime, text: string): boolean {
  const matched = yearFirst.exec(text);
  if (matched === null) return false;
  const [, month = "1", day = "1"] = matched;
  return dateTime.month === Number(month) && dateTime.day === Number(day);
}

const numbersInARow = /\d\s*[-/.]\s*\d|\d\s+\d{1,2}\s+\d/;

function dayWrittenIn(text: string): number | undefined {
  const withoutTimes = text.replaceAll(/\d+:[\d:.]+/g, " ");
  const numbers = (withoutTimes.match(/\d+/g) ?? []).map(Number);
  if (!numbersInARow.test(withoutTimes)) return numbers.find((number) => number <= 31);
  return numbers[0] > 31 ? numbers[2] : numbers[1];
}

function isPastTheEndOfAMonth(dateTime: Temporal.PlainDateTime, text: string): boolean {
  const monthBefore = dateTime.subtract({ months: 1 });
  return dayWrittenIn(text) === monthBefore.daysInMonth + dateTime.day;
}

function readWithoutAFormat(text: string): Temporal.PlainDateTime | null {
  const dateTime = readDateTime(text);
  if (dateTime === null) return null;
  const namesARealDay = isReadByItsNumbers(text)
    ? hasTheNumbersOf(dateTime, text)
    : !isPastTheEndOfAMonth(dateTime, text);
  return namesARealDay ? dateTime : null;
}

function readTyped(text: string, options: TypedDateOptions): Temporal.PlainDateTime | null {
  if (options.parser !== undefined) {
    const parsed = options.parser(text);
    return parsed === undefined || parsed === null || parsed === "" ? null : readDateTime(parsed);
  }
  if (text.trim() === "") return null;
  const today = platformTemporal().Now.plainDateISO();
  const byFormat =
    options.format === undefined
      ? null
      : parseDateTime(text, { format: options.format, locale: options.locale, today });
  return byFormat ?? readWithoutAFormat(text.trim());
}

export function typedDate(text: string, options: TypedDateOptions): DateStringValue | null {
  const dateTime = readTyped(text, options);
  if (dateTime === null || !isDateValid(dateStringOf(dateTime), options)) return null;
  return options.withTime ? dateTimeStringOf(dateTime) : dateStringOf(dateTime);
}
