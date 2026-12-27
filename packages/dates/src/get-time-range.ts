import { secondsOfTime, timeOfSeconds } from "#/src/internal-time.ts";

type GetTimeRangeInput = {
  startTime: string;
  /** The last time the list may hold. It holds it only when the steps land on it. */
  endTime: string;
  /** The time between two entries, such as `00:30` for half an hour. */
  interval: string;
};

/**
 * Lists the times from `startTime` to `endTime` as `HH:mm:ss`, one `interval` apart. An `interval` that is zero or negative, a `startTime` past `endTime` and a `startTime` that is no time give an empty list. An `interval` that is no time gives `startTime` alone.
 *
 * @example getTimeRange({ startTime: "10:00", endTime: "11:15", interval: "00:30" }) // ["10:00:00", "10:30:00", "11:00:00"]
 */
export function getTimeRange(input: GetTimeRangeInput): string[] {
  const end = secondsOfTime(input.endTime);
  const interval = secondsOfTime(input.interval);
  if (interval <= 0) return [];
  const times: string[] = [];
  let current = secondsOfTime(input.startTime);
  let previous = -Infinity;
  while (current <= end && current > previous) {
    times.push(timeOfSeconds(current));
    previous = current;
    current += interval;
  }
  return times;
}
