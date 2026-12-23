import { secondsOfTime } from "#/src/internal-time.ts";

/**
 * Says whether a time is earlier than another. A text that is no time is not earlier than any.
 *
 * @example isTimeBefore("09:30", "10:00:00") // true
 */
export function isTimeBefore(value: string, compareTo: string): boolean {
  return secondsOfTime(value) < secondsOfTime(compareTo);
}
