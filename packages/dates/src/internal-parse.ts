import {
  dayPeriodNames,
  monthNames,
  twoLetterWeekdayNames,
  weekdayNames,
} from "#/src/internal-names.ts";
import { platformTemporal } from "#/src/internal-temporal.ts";
import { type FormatPart, partsOf, type Token } from "#/src/internal-tokens.ts";

type Fields = {
  year?: number;
  month?: number;
  day?: number;
  hour?: number;
  hourOfTwelve?: number;
  isAfternoon?: boolean;
  minute?: number;
  second?: number;
};

type Reader = { pattern: string; read: (text: string) => Fields };

type ReaderIn = (locale: string) => Reader;

function lowered(text: string, locale: string): string {
  return text.toLocaleLowerCase([locale, "en"]);
}

function escaped(text: string): string {
  return text.replace(/[\\^$.*+?()[\]{}|]/g, String.raw`\$&`);
}

function digits(pattern: string, read: (value: number) => Fields): ReaderIn {
  return () => ({ pattern, read: (text) => read(Number.parseInt(text, 10)) });
}

function oneOrTwoDigits(read: (value: number) => Fields): ReaderIn {
  return digits(String.raw`\d{1,2}`, read);
}

function oneOf(
  namesIn: (locale: string) => readonly string[],
  read: (index: number) => Fields,
): ReaderIn {
  return (locale) => {
    const names = namesIn(locale).map((name) => lowered(name, locale));
    return {
      pattern: names.map(escaped).join("|"),
      read: (text) => read(names.indexOf(text)),
    };
  };
}

function everyMonthName(locale: string): readonly string[] {
  return ([true, false] as const).flatMap((besideDay) =>
    (["long", "short"] as const).flatMap((width) => monthNames({ locale, width, besideDay })),
  );
}

function aReader(token: Token): ReaderIn | undefined {
  switch (token) {
    case "YYYY":
      return digits(String.raw`\d{4}`, (year) => ({ year }));
    case "YY":
      return digits(String.raw`\d{2}`, (year) => ({ year: year + (year > 68 ? 1900 : 2000) }));
    case "MMMM":
    case "MMM":
      return oneOf(everyMonthName, (index) => ({ month: (index % 12) + 1 }));
    case "MM":
    case "M":
      return oneOrTwoDigits((month) => ({ month }));
    case "Do":
      return digits(String.raw`\d{1,2}(?:st|nd|rd|th)?`, (day) => ({ day }));
    case "DD":
    case "D":
      return oneOrTwoDigits((day) => ({ day }));
    case "dddd":
      return oneOf(
        (locale) => weekdayNames(locale, "long"),
        () => ({}),
      );
    case "ddd":
      return oneOf(
        (locale) => weekdayNames(locale, "short"),
        () => ({}),
      );
    case "dd":
      return oneOf(twoLetterWeekdayNames, () => ({}));
    case "HH":
    case "H":
      return oneOrTwoDigits((hour) => ({ hour }));
    case "hh":
    case "h":
      return oneOrTwoDigits((hourOfTwelve) => ({ hourOfTwelve }));
    case "mm":
    case "m":
      return oneOrTwoDigits((minute) => ({ minute }));
    case "ss":
    case "s":
      return oneOrTwoDigits((second) => ({ second }));
    case "A":
    case "a":
      return oneOf(
        (locale) => [...dayPeriodNames(locale), "AM", "PM"],
        (index) => ({ isAfternoon: index % 2 === 1 }),
      );
    default:
      return undefined;
  }
}

function readerOf(part: FormatPart, locale: string): Reader | undefined {
  if ("token" in part) return aReader(part.token)?.(locale);
  return {
    pattern: /^\s+$/.test(part.literal) ? String.raw`\s+` : escaped(lowered(part.literal, locale)),
    read: () => ({}),
  };
}

function hourOf(fields: Fields): number | undefined {
  if (fields.hour !== undefined) return fields.hour;
  if (fields.hourOfTwelve === undefined) return 0;
  if (fields.hourOfTwelve < 1 || fields.hourOfTwelve > 12) return undefined;
  if (fields.isAfternoon === undefined) return fields.hourOfTwelve;
  return (fields.hourOfTwelve % 12) + (fields.isAfternoon ? 12 : 0);
}

function dateTimeOf(fields: Fields, today: Temporal.PlainDate): Temporal.PlainDateTime | null {
  const hasYear = fields.year !== undefined;
  const hasMonth = fields.month !== undefined;
  const wanted = {
    year: fields.year ?? today.year,
    month: fields.month ?? (hasYear ? 1 : today.month),
    day: fields.day ?? (hasYear || hasMonth ? 1 : today.day),
    hour: hourOf(fields),
    minute: fields.minute ?? 0,
    second: fields.second ?? 0,
  };
  if (wanted.hour === undefined || wanted.month < 1 || wanted.day < 1) return null;
  const nearest = platformTemporal().PlainDateTime.from(wanted);
  const isWanted =
    nearest.month === wanted.month &&
    nearest.day === wanted.day &&
    nearest.hour === wanted.hour &&
    nearest.minute === wanted.minute &&
    nearest.second === wanted.second;
  return isWanted ? nearest : null;
}

type ParseOptions = {
  format: string;
  locale: string;
  /** Fills in what the format does not hold. */
  today: Temporal.PlainDate;
};

export function parseDateTime(text: string, options: ParseOptions): Temporal.PlainDateTime | null {
  const readers = partsOf(options.format).map((part) => readerOf(part, options.locale));
  if (!readers.every((reader) => reader !== undefined)) return null;
  const whole = new RegExp(`^${readers.map(({ pattern }) => `(${pattern})`).join("")}$`);
  const matched = whole.exec(lowered(text.trim(), options.locale));
  if (matched === null) return null;
  const fields = readers.reduce<Fields>(
    (read, reader, index) => ({ ...read, ...reader.read(matched[index + 1]) }),
    {},
  );
  return dateTimeOf(fields, options.today);
}
