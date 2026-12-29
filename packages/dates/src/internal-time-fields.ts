import {
  type DayPeriod,
  dayPeriodAtTheEnd,
  dayPeriodNamed,
  dayPeriodOf,
  hourOfTheDay,
} from "#/src/internal-day-period.ts";
import {
  clampTime,
  clockText,
  onTwelveHours,
  secondsOfTime,
  timeParts,
} from "#/src/internal-time.ts";
import { readDateTime } from "#/src/internal-values.ts";
import type {
  TimePickerAmPmLabels,
  TimePickerFormat,
  TimePickerPasteSplit,
  TimePickerType,
} from "#/src/types.ts";

export type TimeFields = {
  readonly hours: number | null;
  readonly minutes: number | null;
  readonly seconds: number | null;
  readonly amPm: DayPeriod | null;
};

type WrittenTime = { readonly format: TimePickerFormat; readonly withSeconds: boolean };

export type TimeSettings = WrittenTime & {
  readonly type: TimePickerType;
  readonly amPmLabels: TimePickerAmPmLabels;
  readonly min: string | undefined;
  readonly max: string | undefined;
};

export function amPmLabelsOf(
  given: Partial<TimePickerAmPmLabels> | undefined,
): TimePickerAmPmLabels {
  return { am: given?.am ?? "AM", pm: given?.pm ?? "PM" };
}

export const noFields = {
  hours: null,
  minutes: null,
  seconds: null,
  amPm: null,
} as const satisfies TimeFields;

type WholeTime = {
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number | null;
};

const writtenTime = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/;
const lastTimeOfTheDay = { hours: 23, minutes: 59, seconds: 59 } as const satisfies WholeTime;

function isPart(value: number | null, last: number): value is number {
  return value !== null && Number.isSafeInteger(value) && value >= 0 && value <= last;
}

function readTime(text: string, labels: TimePickerAmPmLabels): WholeTime | null {
  const named = dayPeriodAtTheEnd(text.trim(), labels);
  const [whole, ...parts] = writtenTime.exec((named?.before ?? text).trim()) ?? [];
  if (whole === undefined) return null;
  const [hours, minutes, seconds = null] = parts.map((part) =>
    part === undefined ? null : Number(part),
  );
  const isTime =
    isPart(hours, Infinity) && isPart(minutes, 59) && (seconds === null || isPart(seconds, 59));
  if (!isTime) return null;
  if (named === null) return { hours, minutes, seconds };
  const isOnTheClock = hours >= 1 && hours <= 12;
  return isOnTheClock ? { hours: hourOfTheDay(hours, named.period), minutes, seconds } : null;
}

export function readTimeFields(
  text: string,
  settings: Pick<TimeSettings, "type" | "format" | "amPmLabels">,
): TimeFields {
  const read = readTime(text, settings.amPmLabels);
  if (read === null) return noFields;
  const time = settings.type === "time" && read.hours > 23 ? lastTimeOfTheDay : read;
  return inFormat({ ...time, amPm: null }, "24h", settings.format);
}

export function changedFields(before: TimeFields, change: Partial<TimeFields>): TimeFields {
  return {
    hours: change.hours === undefined ? before.hours : change.hours,
    minutes: change.minutes === undefined ? before.minutes : change.minutes,
    seconds: change.seconds === undefined ? before.seconds : change.seconds,
    amPm: change.amPm === undefined ? before.amPm : change.amPm,
  };
}

function hourIn(hours: number, amPm: DayPeriod | null): number {
  return amPm === null ? hours : hourOfTheDay(hours, amPm);
}

export function inFormat(
  fields: TimeFields,
  from: TimePickerFormat,
  to: TimePickerFormat,
): TimeFields {
  if (from === to) return fields;
  if (fields.hours === null) return changedFields(fields, { amPm: null });
  return changedFields(
    fields,
    to === "12h"
      ? { hours: onTwelveHours(fields.hours), amPm: dayPeriodOf(fields.hours) }
      : { hours: hourIn(fields.hours, fields.amPm), amPm: null },
  );
}

export function writeTimeFields(fields: TimeFields, written: WrittenTime): string {
  if (!isPart(fields.hours, Infinity) || !isPart(fields.minutes, 59)) return "";
  if (written.format === "12h" && fields.amPm === null) return "";
  const hour = hourIn(fields.hours, written.format === "24h" ? null : fields.amPm);
  if (!written.withSeconds) return clockText([hour, fields.minutes]);
  return isPart(fields.seconds, 59) ? clockText([hour, fields.minutes, fields.seconds]) : "";
}

export function pastedTime(
  text: string,
  settings: TimeSettings,
  pasteSplit: TimePickerPasteSplit | undefined,
): string | null {
  const split =
    pasteSplit?.({ time: text, format: settings.format, amPmLabels: settings.amPmLabels }) ?? null;
  const given = split && {
    ...split,
    amPm: split.amPm === null ? null : dayPeriodNamed(split.amPm, settings.amPmLabels),
  };
  const fields = pasteSplit === undefined ? readTimeFields(text, settings) : (given ?? noFields);
  const pasted = writeTimeFields(fields, settings);
  if (pasted === "") return null;
  const time = clampTime(pasted, {
    min: settings.min || "00:00:00",
    max: settings.max || (settings.type === "duration" ? undefined : "23:59:59"),
    withSeconds: settings.withSeconds,
  });
  return Number.isNaN(secondsOfTime(time)) ? null : time;
}

function clockTimeOf(value: string | Date): string {
  if (typeof value === "string") return value;
  const dateTime = readDateTime(value);
  return dateTime === null ? "" : clockText([dateTime.hour, dateTime.minute, dateTime.second]);
}

export function timeLabel(
  value: string | Date,
  written: WrittenTime & Pick<TimeSettings, "amPmLabels">,
): string | null {
  const { hours, minutes, seconds } = timeParts(clockTimeOf(value));
  if (hours === null || minutes === null) return null;
  const afterTheHour = written.withSeconds ? [minutes, seconds ?? 0] : [minutes];
  if (written.format === "24h") return clockText([hours, ...afterTheHour]);
  return `${onTwelveHours(hours)}:${clockText(afterTheHour)} ${written.amPmLabels[dayPeriodOf(hours)]}`;
}
