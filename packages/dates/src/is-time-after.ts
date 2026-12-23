import { secondsOfTime } from "#/src/internal-time.ts";

/**
 * Says whether a time is later than another. A text that is no time is not later than any.
 *
 * @example isTimeAfter("10:00:01", "10:00") // true
 */
export function isTimeAfter(value: string, compareTo: string): boolean {
  return secondsOfTime(value) > secondsOfTime(compareTo);
}
