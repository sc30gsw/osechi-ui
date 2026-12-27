import { isSameTime, numbersIn, secondsOfTime } from "#/src/internal-time.ts";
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
  return (limits.disableTime ?? []).some(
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

function areCrossed(limits: TimeInputLimits): boolean {
  if (!limits.minTime || !limits.maxTime) return false;
  return isEarlier(limits.maxTime, limits.minTime, limits.withSeconds);
}

function lastSecondOf(time: string): string {
  return hasSeconds(time) ? time : `${time}:59`;
}

export function nativeTimeLimits(
  limits: TimeInputLimits,
  started: unknown,
): { min?: string; max?: string } {
  if (areCrossed(limits)) return {};
  if (!limits.withSeconds && typeof started === "string" && hasSeconds(started)) return {};
  const max = limits.maxTime || undefined;
  return {
    min: limits.minTime || undefined,
    max: max && limits.withSeconds ? lastSecondOf(max) : max,
  };
}

export function timeLimitOn(
  value: DateStringValue | null,
  limit: DateValue | undefined,
): string | undefined {
  if (!value || !limit) return undefined;
  const written = toDateTimeString(limit);
  return isSamePeriod(value, written, "day") ? written.split(" ")[1] : undefined;
}
