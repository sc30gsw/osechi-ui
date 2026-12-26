import { monthWeeks } from "#/src/internal-weeks.ts";
import { type DateStringValue, type DayOfWeek } from "#/src/types.ts";

type GetMonthDaysInput = {
  /** Any date of the month. */
  month: DateStringValue;
  /** The day each week starts on, from `0` for Sunday to `6` for Saturday. Monday when none is given. */
  firstDayOfWeek: DayOfWeek | undefined;
  /** Gives six weeks for every month, so that all months are as tall. */
  consistentWeeks: boolean | undefined;
};

/**
 * Gives the weeks of a month, each as seven days written `YYYY-MM-DD`. The first and the last week hold days of the months beside it. A month that is no date has no weeks.
 *
 * @example getMonthDays({ month: "2022-05-01", firstDayOfWeek: 1, consistentWeeks: false }).length // 6
 */
export function getMonthDays(input: GetMonthDaysInput): DateStringValue[][] {
  return monthWeeks(input.month, input);
}
