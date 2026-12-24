import {
  dayPeriodNames,
  languageTag,
  monthNames,
  type NameWidth,
  twoLetterWeekdayNames,
  weekdayNames,
} from "#/src/internal-names.ts";
import { namesADay, partsOf, type Token } from "#/src/internal-tokens.ts";
import { invalidDate } from "#/src/internal-values.ts";

type Printed = {
  dateTime: Temporal.PlainDateTime;
  locale: string;
  besideDay: boolean;
};

function padded(value: number | undefined, length: number): string {
  return String(value ?? "").padStart(length, "0");
}

function onTwelveHours(hour: number): number {
  return hour % 12 || 12;
}

function localMoment(dateTime: Temporal.PlainDateTime): Date {
  const { year, month, day, hour, minute, second, millisecond } = dateTime;
  const moment = new Date(year, month - 1, day, hour, minute, second, millisecond);
  if (year < 0 || year > 99) return moment;
  // The constructor takes a year below 100 for one of the twentieth century.
  moment.setFullYear(year, month - 1, day);
  moment.setHours(hour, minute, second, millisecond);
  return moment;
}

function unixTime(dateTime: Temporal.PlainDateTime, unit: { milliseconds: number }): string {
  const since = localMoment(dateTime).getTime();
  return Number.isNaN(since) ? invalidDate : String(Math.floor(since / unit.milliseconds));
}

function ordinalOf(day: number, locale: string): string {
  if (!/^en(?:-|$)/i.test(locale)) return String(day);
  const endings: Readonly<Record<number, string>> = { 1: "st", 2: "nd", 3: "rd" };
  const isATeen = day > 10 && day < 14;
  return `${day}${(isATeen ? undefined : endings[day % 10]) ?? "th"}`;
}

function dayPeriodOf(printed: Printed): string {
  return dayPeriodNames(printed.locale)[printed.dateTime.hour < 12 ? 0 : 1];
}

function monthNameOf(printed: Printed, width: NameWidth): string {
  return monthNames({ locale: printed.locale, width, besideDay: printed.besideDay })[
    printed.dateTime.month - 1
  ];
}

function sundayFirst(dateTime: Temporal.PlainDateTime): number {
  return dateTime.dayOfWeek % 7;
}

const printers: Readonly<Record<Token, (printed: Printed) => string>> = Object.freeze({
  YYYY: ({ dateTime }) => padded(dateTime.year, 4),
  YY: ({ dateTime }) => padded(dateTime.year % 100, 2),
  GGGG: ({ dateTime }) => String(dateTime.yearOfWeek),
  MMMM: (printed) => monthNameOf(printed, "long"),
  MMM: (printed) => monthNameOf(printed, "short"),
  MM: ({ dateTime }) => padded(dateTime.month, 2),
  M: ({ dateTime }) => String(dateTime.month),
  Do: ({ dateTime, locale }) => ordinalOf(dateTime.day, locale),
  DD: ({ dateTime }) => padded(dateTime.day, 2),
  D: ({ dateTime }) => String(dateTime.day),
  dddd: ({ dateTime, locale }) => weekdayNames(locale, "long")[sundayFirst(dateTime)],
  ddd: ({ dateTime, locale }) => weekdayNames(locale, "short")[sundayFirst(dateTime)],
  dd: ({ dateTime, locale }) => twoLetterWeekdayNames(locale)[sundayFirst(dateTime)],
  d: ({ dateTime }) => String(sundayFirst(dateTime)),
  HH: ({ dateTime }) => padded(dateTime.hour, 2),
  H: ({ dateTime }) => String(dateTime.hour),
  hh: ({ dateTime }) => padded(onTwelveHours(dateTime.hour), 2),
  h: ({ dateTime }) => String(onTwelveHours(dateTime.hour)),
  kk: ({ dateTime }) => padded(dateTime.hour || 24, 2),
  k: ({ dateTime }) => String(dateTime.hour || 24),
  mm: ({ dateTime }) => padded(dateTime.minute, 2),
  m: ({ dateTime }) => String(dateTime.minute),
  SSS: ({ dateTime }) => padded(dateTime.millisecond, 3),
  ss: ({ dateTime }) => padded(dateTime.second, 2),
  s: ({ dateTime }) => String(dateTime.second),
  A: dayPeriodOf,
  a: (printed) => dayPeriodOf(printed).toLowerCase(),
  Q: ({ dateTime }) => String(Math.ceil(dateTime.month / 3)),
  WW: ({ dateTime }) => padded(dateTime.weekOfYear, 2),
  W: ({ dateTime }) => String(dateTime.weekOfYear),
  X: ({ dateTime }) => unixTime(dateTime, { milliseconds: 1000 }),
  x: ({ dateTime }) => unixTime(dateTime, { milliseconds: 1 }),
  ZZ: () => "",
  Z: () => "",
  zzz: () => "",
  z: () => "",
});

type FormatOptions = { format: string; locale: string };

export function formatDateTime(dateTime: Temporal.PlainDateTime, options: FormatOptions): string {
  const parts = partsOf(options.format);
  const locale = languageTag(options.locale);
  const besideDay = namesADay(parts);
  return parts
    .map((part) =>
      "token" in part ? printers[part.token]({ dateTime, locale, besideDay }) : part.literal,
    )
    .join("");
}
