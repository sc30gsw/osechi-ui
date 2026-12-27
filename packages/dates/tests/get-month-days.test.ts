import { expect, test } from "vite-plus/test";
import { getMonthDays } from "#/src/get-month-days.ts";

const edgesOf = (weeks: string[][]) => [weeks.length, weeks[0]?.[0], weeks.at(-1)?.at(-1)];

test("a month gives its weeks, each with seven days", () => {
  const input = { month: "2021-02-17", firstDayOfWeek: undefined, consistentWeeks: undefined };
  expect(edgesOf(getMonthDays(input))).toEqual([4, "2021-02-01", "2021-02-28"]);
  expect(edgesOf(getMonthDays({ ...input, firstDayOfWeek: 0 }))).toEqual([
    5,
    "2021-01-31",
    "2021-03-06",
  ]);
  expect(edgesOf(getMonthDays({ ...input, consistentWeeks: true }))).toEqual([
    6,
    "2021-02-01",
    "2021-03-14",
  ]);
});

test("a month that is no date has no weeks", () => {
  expect(getMonthDays({ month: "no date", firstDayOfWeek: 1, consistentWeeks: true })).toEqual([]);
});
