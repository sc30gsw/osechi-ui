import { type Accessor, createMemo } from "solid-js";
import { isSamePeriod, type Period } from "#/src/internal-periods.ts";
import { dateInTabOrder } from "#/src/internal-tab-order.ts";
import type { DateStringValue } from "#/src/types.ts";

type TabStopInput = {
  readonly dates: Accessor<readonly DateStringValue[]>;
  readonly controls: Accessor<
    ReadonlyMap<DateStringValue, { readonly disabled?: unknown; readonly selected?: unknown }>
  >;
  readonly today: Accessor<string | undefined>;
  readonly period: Accessor<Period>;
};

export function createTabStop({
  dates,
  controls,
  today,
  period,
}: TabStopInput): Accessor<string | undefined> {
  return createMemo(() => {
    const now = today();
    const first = dateInTabOrder({
      dates: dates(),
      isDisabled: (date) => Boolean(controls().get(date)?.disabled),
      isSelected: (date) => Boolean(controls().get(date)?.selected),
      isCurrent: (date) => now !== undefined && isSamePeriod(date, now, period()),
    });
    return first ?? (period() === "quarter" ? undefined : now);
  });
}
