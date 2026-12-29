import type { DateBounds } from "#/src/internal-bounds.ts";
import { isDateValid } from "#/src/internal-bounds.ts";
import { parseDateTime } from "#/src/internal-parse.ts";
import { platformTemporal } from "#/src/internal-temporal.ts";
import {
  dateStringOf,
  dateTimeStringOf,
  type PresentDate,
  readDateTime,
} from "#/src/internal-values.ts";
import type { DateStringValue } from "#/src/types.ts";

type TypedDateOptions = DateBounds & {
  /** Undefined where the app writes the text itself, so that no format can read it. */
  readonly format: string | undefined;
  readonly locale: string;
  readonly withTime: boolean;
  readonly parser: ((text: string) => PresentDate | null | undefined) | undefined;
};

const inNumbers = /^[+-]?\d{4}[\d\s/:.T-]*$/;
const yearFirst =
  /^\d{4}(?:[-/](\d{1,2})(?:[-/](\d{1,2})(?:[ T](?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?)?)?)?$/;

/** Numbers past the end of a month, a year or a day name no date. `readDateTime` would count on into the next one. */
function readWithoutAFormat(text: string): Temporal.PlainDateTime | null {
  const dateTime = readDateTime(text);
  if (dateTime === null || !inNumbers.test(text)) return dateTime;
  const matched = yearFirst.exec(text);
  if (matched === null) return null;
  const [, month = "1", day = "1"] = matched;
  return dateTime.month === Number(month) && dateTime.day === Number(day) ? dateTime : null;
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
  return byFormat ?? readWithoutAFormat(text);
}

/** The date a text names, or `null` when it names none or one out of bounds. */
export function typedDate(text: string, options: TypedDateOptions): DateStringValue | null {
  const dateTime = readTyped(text, options);
  if (dateTime === null || !isDateValid(dateStringOf(dateTime), options)) return null;
  return options.withTime ? dateTimeStringOf(dateTime) : dateStringOf(dateTime);
}
