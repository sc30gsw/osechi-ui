import { secondsOfTime } from "#/src/internal-time.ts";

/**
 * Says whether a time is later than another. A missing or empty part counts as zero, and a time with a part that is no number is neither before nor after any.
 *
 * @example isTimeAfter("10:00:01", "10:00") // true
 */
export function isTimeAfter(value: string, compareTo: string): boolean {
  return secondsOfTime(value) > secondsOfTime(compareTo);
}
