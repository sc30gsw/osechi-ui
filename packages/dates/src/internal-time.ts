import { type TimePickerPasteSplit } from "#/src/types.ts";

export type TimeFields = NonNullable<ReturnType<TimePickerPasteSplit>>;

type TimeParts = Omit<TimeFields, "amPm">;

type TimeLimits = {
  min: string | undefined;
  max: string | undefined;
  withSeconds: boolean;
};

function paddedPart(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

export function clockText(parts: readonly number[]): string {
  return parts.map(paddedPart).join(":");
}

export function digitsOfHours(hours: number | null, minHoursDigits: number): number {
  return Math.max(minHoursDigits, paddedPart(hours ?? 0).length);
}

export function onTwelveHours(hour: number): number {
  return hour % 12 === 0 ? 12 : hour % 12;
}

export function numbersIn(time: string): number[] {
  return time.split(":").map(Number);
}

function orNull(value: number): number | null {
  return Number.isNaN(value) ? null : value;
}

export function timeParts(time: string): TimeParts {
  const [hours = NaN, minutes = NaN, seconds = NaN] = numbersIn(time);
  return { hours: orNull(hours), minutes: orNull(minutes), seconds: orNull(seconds) };
}

export function secondsOfTime(time: string): number {
  const [hours = 0, minutes = 0, seconds = 0] = numbersIn(time);
  return hours * 3600 + minutes * 60 + seconds;
}

function partsOfSeconds(total: number): [hours: number, minutes: number, seconds: number] {
  return [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
}

export function timeOfSeconds(total: number): string {
  return clockText(partsOfSeconds(total));
}

export function clampTime(time: string, limits: TimeLimits): string {
  const wanted = secondsOfTime(time);
  const min = limits.min ? secondsOfTime(limits.min) : -Infinity;
  const max = limits.max ? secondsOfTime(limits.max) : Infinity;
  if (limits.withSeconds) return timeOfSeconds(Math.max(min, Math.min(wanted, max)));
  const firstMinute = Math.ceil(min / 60) * 60;
  const lastMinute = Math.floor(max / 60) * 60;
  const nearest = Math.max(firstMinute, Math.min(wanted, lastMinute));
  return clockText(partsOfSeconds(nearest).slice(0, 2));
}

export function isSameTime(time: string, other: string, withSeconds: boolean): boolean {
  const one = timeParts(time);
  const two = timeParts(other);
  const isSameMinute = one.hours === two.hours && one.minutes === two.minutes;
  return isSameMinute && (!withSeconds || one.seconds === two.seconds);
}
