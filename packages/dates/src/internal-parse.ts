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

function lowered(text: string, locale: string): string {
  return text.toLocaleLowerCase([locale, "en"]);
}

function escaped(text: string): string {
  return text.replace(/[\\^$.*+?()[\]{}|]/g, String.raw`\$&`);
}

function digits(pattern: string, read: (value: number) => Fields): Reader {
  return { pattern, read: (text) => read(Number.parseInt(text, 10)) };
}

function oneOrTwoDigits(read: (value: number) => Fields): Reader {
  return digits(String.raw`\d{1,2}`, read);
}

function oneOf(
  names: readonly string[],
  locale: string,
  read: (index: number) => Fields = () => ({}),
): Reader {
  const known = names.map((name) => lowered(name, locale));
  return { pattern: known.map(escaped).join("|"), read: (text) => read(known.indexOf(text)) };
}

function monthName(locale: string): Reader {
  const names = ([true, false] as const).flatMap((besideDay) =>
    (["long", "short"] as const).flatMap((width) => monthNames({ locale, width, besideDay })),
  );
  return oneOf(names, locale, (index) => ({ month: (index % 12) + 1 }));
}

function dayPeriod(locale: string): Reader {
  const names = [...dayPeriodNames(locale), "AM", "PM"];
  return oneOf(names, locale, (index) => ({ isAfternoon: index % 2 === 1 }));
}

function monthNumber(): Reader {
  return oneOrTwoDigits((month) => ({ month }));
}

function dayOfTheMonth(): Reader {
  return oneOrTwoDigits((day) => ({ day }));
}

function hourOfTheDay(): Reader {
  return oneOrTwoDigits((hour) => ({ hour }));
}

function hourOfTwelve(): Reader {
  return oneOrTwoDigits((hour) => ({ hourOfTwelve: hour }));
}

function minuteOfTheHour(): Reader {
  return oneOrTwoDigits((minute) => ({ minute }));
}

function secondOfTheMinute(): Reader {
  return oneOrTwoDigits((second) => ({ second }));
}

const readers: Readonly<Partial<Record<Token, (locale: string) => Reader>>> = Object.freeze({
  YYYY: () => digits(String.raw`\d{4}`, (year) => ({ year })),
  YY: () => digits(String.raw`\d{2}`, (year) => ({ year: year + (year > 68 ? 1900 : 2000) })),
  MMMM: monthName,
  MMM: monthName,
  MM: monthNumber,
  M: monthNumber,
  Do: () => digits(String.raw`\d{1,2}(?:st|nd|rd|th)?`, (day) => ({ day })),
  DD: dayOfTheMonth,
  D: dayOfTheMonth,
  dddd: (locale) => oneOf(weekdayNames(locale, "long"), locale),
  ddd: (locale) => oneOf(weekdayNames(locale, "short"), locale),
  dd: (locale) => oneOf(twoLetterWeekdayNames(locale), locale),
  HH: hourOfTheDay,
  H: hourOfTheDay,
  hh: hourOfTwelve,
  h: hourOfTwelve,
  mm: minuteOfTheHour,
  m: minuteOfTheHour,
  ss: secondOfTheMinute,
  s: secondOfTheMinute,
  A: dayPeriod,
  a: dayPeriod,
});

function readerOf(part: FormatPart, locale: string): Reader | undefined {
  if ("token" in part) return readers[part.token]?.(locale);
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
  const inOrder = partsOf(options.format).map((part) => readerOf(part, options.locale));
  if (!inOrder.every((reader) => reader !== undefined)) return null;
  const whole = new RegExp(`^${inOrder.map(({ pattern }) => `(${pattern})`).join("")}$`);
  const matched = whole.exec(lowered(text.trim(), options.locale));
  if (matched === null) return null;
  const fields = inOrder.reduce<Fields>(
    (read, reader, index) => ({ ...read, ...reader.read(matched[index + 1]) }),
    {},
  );
  return dateTimeOf(fields, options.today);
}
