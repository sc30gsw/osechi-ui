import {
  clampTime,
  clockText,
  onTwelveHours,
  secondsOfTime,
  type TimeParts,
  timeParts,
} from "#/src/internal-time.ts";
import {
  type TimePickerAmPmLabels,
  type TimePickerFormat,
  type TimePickerPasteSplit,
} from "#/src/types.ts";

type TimeFields = ReturnType<TimePickerPasteSplit>;

type TimeNotation = { format: TimePickerFormat; amPmLabels: TimePickerAmPmLabels };

type WrittenTime = TimeNotation & { withSeconds: boolean };

type PasteOptions = WrittenTime & {
  isDuration: boolean;
  min: string | undefined;
  max: string | undefined;
  pasteSplit: TimePickerPasteSplit | undefined;
};

function dayPeriodOf(hour: number, labels: TimePickerAmPmLabels): string {
  return hour >= 12 ? labels.pm : labels.am;
}

function onTwelveHourClock(parts: TimeParts, labels: TimePickerAmPmLabels): TimeFields {
  if (parts.hours === null) return { hours: null, minutes: null, seconds: null, amPm: null };
  return {
    hours: onTwelveHours(parts.hours),
    minutes: parts.minutes,
    seconds: parts.seconds,
    amPm: dayPeriodOf(parts.hours, labels),
  };
}

export function readTimeFields(time: string, notation: TimeNotation): TimeFields {
  if (time === "") return { hours: null, minutes: null, seconds: null, amPm: null };
  const parts = timeParts(time);
  if (notation.format === "12h") return onTwelveHourClock(parts, notation.amPmLabels);
  return { ...parts, amPm: null };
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

export function writeTimeFields(fields: TimeFields, written: WrittenTime): string {
  if (fields.hours === null || fields.minutes === null) return "";
  const hour = hourOfTheDay(fields.hours, fields.amPm, written);
  if (hour === undefined) return "";
  if (!written.withSeconds) return clockText([hour, fields.minutes]);
  return fields.seconds === null ? "" : clockText([hour, fields.minutes, fields.seconds]);
}

function splitPaste(text: string, options: PasteOptions): TimeFields {
  if (options.pasteSplit === undefined) return readTimeFields(text, options);
  return options.pasteSplit({
    time: text,
    format: options.format,
    amPmLabels: options.amPmLabels,
  });
}

export function pastedTime(text: string, options: PasteOptions): string | null {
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
  return `${value.getHours()}:${value.getMinutes()}:${value.getSeconds()}`;
}

export function timeLabel(value: string | Date, written: WrittenTime): string | null {
  const { hours, minutes, seconds } = timeParts(clockTimeOf(value));
  if (hours === null || minutes === null) return null;
  const afterTheHour = written.withSeconds ? [minutes, seconds ?? 0] : [minutes];
  if (written.format === "24h") return clockText([hours, ...afterTheHour]);
  return `${onTwelveHours(hours)}:${clockText(afterTheHour)} ${dayPeriodOf(hours, written.amPmLabels)}`;
}
