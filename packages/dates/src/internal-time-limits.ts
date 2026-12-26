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

function isEarlier(time: string, other: string, withSeconds: boolean | undefined): boolean {
  const seconds = secondsOfTime(time);
  const otherSeconds = secondsOfTime(other);
  const toTheSecond = withSeconds && numbersIn(time).length > 2 && numbersIn(other).length > 2;
  return toTheSecond
    ? seconds < otherSeconds
    : Math.floor(seconds / 60) < Math.floor(otherSeconds / 60);
}

export function passedTimeLimit(time: string, limits: TimeInputLimits): string | undefined {
  const { minTime, maxTime, withSeconds } = limits;
  if (time === "") return undefined;
  if (minTime && isEarlier(time, minTime, withSeconds)) return minTime;
  if (maxTime && isEarlier(maxTime, time, withSeconds)) return maxTime;
  return undefined;
}

export function timeLimitOn(
  value: DateStringValue | null,
  limit: DateValue | undefined,
): string | undefined {
  if (!value || !limit) return undefined;
  const written = toDateTimeString(limit);
  return isSamePeriod(value, written, "day") ? written.split(" ")[1] : undefined;
}
