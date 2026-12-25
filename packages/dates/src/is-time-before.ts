import { secondsOfTime } from "#/src/internal-time.ts";

/**
 * Says whether a time is earlier than another. A missing or empty part counts as zero, and a time with a part that is no number is neither before nor after any.
 *
 * @example isTimeBefore("09:30", "10:00:00") // true
 */
export function isTimeBefore(value: string, compareTo: string): boolean {
  return secondsOfTime(value) < secondsOfTime(compareTo);
}
