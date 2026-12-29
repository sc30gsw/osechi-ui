import { clockText, isSameTime, numbersIn, secondsOfTime } from "#/src/internal-time.ts";
import { isSamePeriod } from "#/src/internal-periods.ts";
import { isTimeAfter } from "#/src/is-time-after.ts";
import { isTimeBefore } from "#/src/is-time-before.ts";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import { type DateStringValue, type DateValue } from "#/src/types.ts";

type TimeGridLimits = {
  minTime?: string;
  maxTime?: string;
  disableTime?: readonly string[] | ((time: string) => boolean);
  disabled?: boolean;
  withSeconds: boolean;
};

function isExcluded(time: string, limits: TimeGridLimits): boolean {
  if (typeof limits.disableTime === "function") return limits.disableTime(time);
  return !!limits.disableTime?.some(
    (excluded) => excluded !== "" && isSameTime(time, excluded, limits.withSeconds),
  );
}

export function isTimeDisabled(time: string, limits: TimeGridLimits): boolean {
  if (limits.disabled) return true;
  if (limits.minTime && isTimeBefore(time, limits.minTime)) return true;
  if (limits.maxTime && isTimeAfter(time, limits.maxTime)) return true;
  return isExcluded(time, limits);
}

type TimeInputLimits = Pick<TimeGridLimits, "minTime" | "maxTime"> & { withSeconds?: boolean };

function hasSeconds(time: string): boolean {
  return numbersIn(time).length > 2;
}

function minuteOf(time: string): number {
  return Math.floor(secondsOfTime(time) / 60);
}

function isEarlier(time: string, other: string, withSeconds: boolean | undefined): boolean {
  return withSeconds && hasSeconds(time) && hasSeconds(other)
    ? secondsOfTime(time) < secondsOfTime(other)
    : minuteOf(time) < minuteOf(other);
}

export function passedTimeLimit(time: string, limits: TimeInputLimits): string | undefined {
  if (time === "") return undefined;
  if (limits.minTime && isEarlier(time, limits.minTime, limits.withSeconds)) return limits.minTime;
  if (limits.maxTime && isEarlier(limits.maxTime, time, limits.withSeconds)) return limits.maxTime;
  return undefined;
}

type PickerLimits = {
  readonly min: string | undefined;
  readonly max: string | undefined;
  readonly withSeconds: boolean;
};

function filledTime(start: readonly number[], rest: number): readonly number[] {
  return [start[0] ?? 0, start[1] ?? rest, start[2] ?? rest];
}

export function isTimeOutside(start: readonly number[], limits: PickerLimits): boolean {
  const first = secondsOfTime(clockText(filledTime(start, 0)));
  const last = secondsOfTime(clockText(filledTime(start, 59)));
  const isPastTheLast = limits.max ? first > secondsOfTime(limits.max) : false;
  if (!limits.min || isPastTheLast) return isPastTheLast;
  const lastShown = limits.withSeconds ? last : Math.floor(last / 60) * 60;
  return lastShown < secondsOfTime(limits.min);
}

export function isPresetOutside(time: string, limits: PickerLimits): boolean {
  const seconds = secondsOfTime(time);
  const isTooEarly = Boolean(limits.min) && seconds < secondsOfTime(limits.min ?? "");
  return isTooEarly || (Boolean(limits.max) && seconds > secondsOfTime(limits.max ?? ""));
}

export function timeLimitOn(
  value: DateStringValue | null,
  limit: DateValue | undefined,
): string | undefined {
  if (!value || !limit) return undefined;
  const written = toDateTimeString(limit);
  return isSamePeriod(value, written, "day") ? written.split(" ")[1] : undefined;
}
