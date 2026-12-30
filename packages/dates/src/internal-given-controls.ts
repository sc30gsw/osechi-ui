import { type DateBounds, isOutOfBounds } from "#/src/internal-bounds.ts";
import type { DateListControlProps, GetDateListControlProps } from "#/src/internal-date-list.tsx";
import type { ListedPeriod } from "#/src/internal-lists.ts";
import type { GivenToDay, MonthSettings } from "#/src/internal-shared-settings.ts";
import type { DateStringValue } from "#/src/types.ts";

export function givenDay(
  date: DateStringValue,
  disabled: boolean,
  getDayProps: MonthSettings["getDayProps"],
): GivenToDay {
  return { disabled, ...getDayProps?.(date) };
}

export function givenListControl(
  date: DateStringValue,
  period: ListedPeriod,
  bounds: DateBounds,
  controlProps: GetDateListControlProps | undefined,
): DateListControlProps {
  return { disabled: isOutOfBounds(date, period, bounds), ...controlProps?.(date) };
}
