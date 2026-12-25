import { addPeriods, periodStart } from "#/src/internal-periods.ts";
import { type DateStringValue } from "#/src/types.ts";

export const lists = {
  month: { page: "year", count: 12, columns: 3 },
  quarter: { page: "year", count: 4, columns: 4 },
  year: { page: "decade", count: 10, columns: 3 },
} as const;

export type ListedPeriod = keyof typeof lists;

export function listRows(
  page: DateStringValue,
  period: ListedPeriod,
): readonly (readonly DateStringValue[])[] {
  const list = lists[period];
  const first = periodStart(page, list.page);
  const dates = Array.from({ length: list.count }, (_, index) => addPeriods(first, index, period));
  return Array.from({ length: Math.ceil(list.count / list.columns) }, (_, row) =>
    dates.slice(row * list.columns, (row + 1) * list.columns),
  );
}

export function decadeRange(
  decade: DateStringValue,
): readonly [first: DateStringValue, last: DateStringValue] {
  const first = periodStart(decade, "decade");
  return [first, addPeriods(first, lists.year.count - 1, "year")];
}
