import {
  clampTime,
  clockText,
  numbersIn,
  onTwelveHours,
  secondsOfTime,
  type TimeFields,
  timeParts,
} from "#/src/internal-time.ts";
import { readDateTime } from "#/src/internal-values.ts";
import {
  type TimePickerAmPmLabels,
  type TimePickerFormat,
  type TimePickerPasteSplit,
} from "#/src/types.ts";

export type TimeNotation = { format: TimePickerFormat; amPmLabels: TimePickerAmPmLabels };

type WrittenTime = TimeNotation & { withSeconds: boolean };

export type TimeOptions = WrittenTime & {
  isDuration: boolean;
  min: string | undefined;
  max: string | undefined;
  pasteSplit: TimePickerPasteSplit | undefined;
};

export const defaultAmPmLabels = { am: "AM", pm: "PM" } as const satisfies TimePickerAmPmLabels;

function dayPeriodOf(hour: number, labels: TimePickerAmPmLabels): string {
  return hour >= 12 ? labels.pm : labels.am;
}

export const noFields = { hours: null, minutes: null, seconds: null, amPm: null } as const;

export function readTimeFields(time: string, notation: TimeNotation): Readonly<TimeFields> {
  if (time === "") return noFields;
  const parts = timeParts(time);
  if (notation.format === "24h") return { ...parts, amPm: null };
  if (parts.hours === null) return noFields;
  const amPm = dayPeriodOf(parts.hours, notation.amPmLabels);
  return { ...parts, hours: onTwelveHours(parts.hours), amPm };
}

function hourOfTheDay(
  hours: number,
  amPm: string | null,
  notation: TimeNotation,
): number | undefined {
  if (notation.format === "24h") return hours;
  if (amPm === null) return undefined;
  if (amPm === notation.amPmLabels.pm && hours !== 12) return hours + 12;
  return amPm === notation.amPmLabels.am && hours === 12 ? 0 : hours;
}

function relabelled(amPm: string | null, from: TimePickerAmPmLabels, to: TimePickerAmPmLabels) {
  if (amPm === from.am) return to.am;
  return amPm === from.pm ? to.pm : amPm;
}

export function hoursInNotation(
  fields: Readonly<TimeFields>,
  from: TimeNotation,
  to: TimeNotation,
): Pick<TimeFields, "hours" | "amPm"> {
  if (from.format === to.format) {
    const amPm = relabelled(fields.amPm, from.amPmLabels, to.amPmLabels);
    return { hours: fields.hours, amPm };
  }
  if (fields.hours === null) return { hours: null, amPm: null };
  if (to.format === "24h") {
    return { hours: hourOfTheDay(fields.hours, fields.amPm, from) ?? fields.hours, amPm: null };
  }
  return { hours: onTwelveHours(fields.hours), amPm: dayPeriodOf(fields.hours, to.amPmLabels) };
}

export function writeTimeFields(fields: Readonly<TimeFields>, written: WrittenTime): string {
  if (fields.hours === null || fields.minutes === null) return "";
  const hour = hourOfTheDay(fields.hours, fields.amPm, written);
  if (hour === undefined) return "";
  if (!written.withSeconds) return clockText([hour, fields.minutes]);
  return fields.seconds === null ? "" : clockText([hour, fields.minutes, fields.seconds]);
}

function splitPaste(text: string, options: TimeOptions): Readonly<TimeFields> {
  if (options.pasteSplit === undefined) {
    return numbersIn(text).some(Number.isNaN) ? noFields : readTimeFields(text, options);
  }
  return (
    options.pasteSplit({ time: text, format: options.format, amPmLabels: options.amPmLabels }) ??
    noFields
  );
}

export function pastedTime(text: string, options: TimeOptions): string | null {
  const pasted = writeTimeFields(splitPaste(text, options), options);
  if (pasted === "") return null;
  const time = clampTime(pasted, {
    min: options.min || "00:00:00",
    max: options.max || (options.isDuration ? undefined : "23:59:59"),
    withSeconds: options.withSeconds,
  });
  return Number.isNaN(secondsOfTime(time)) ? null : time;
}

function clockTimeOf(value: string | Date): string {
  if (typeof value === "string") return value;
  const dateTime = readDateTime(value);
  return dateTime === null ? "" : clockText([dateTime.hour, dateTime.minute, dateTime.second]);
}

export function timeLabel(value: string | Date, written: WrittenTime): string | null {
  const { hours, minutes, seconds } = timeParts(clockTimeOf(value));
  if (hours === null || minutes === null) return null;
  const afterTheHour = written.withSeconds ? [minutes, seconds ?? 0] : [minutes];
  if (written.format === "24h") return clockText([hours, ...afterTheHour]);
  return `${onTwelveHours(hours)}:${clockText(afterTheHour)} ${dayPeriodOf(hours, written.amPmLabels)}`;
}
