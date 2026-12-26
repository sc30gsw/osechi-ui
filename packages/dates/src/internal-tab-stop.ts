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

export function createTabStop(input: TabStopInput): Accessor<string | undefined> {
  return createMemo(() => {
    const now = input.today();
    const first = dateInTabOrder({
      dates: input.dates(),
      isDisabled: (date) => Boolean(input.controls().get(date)?.disabled),
      isSelected: (date) => Boolean(input.controls().get(date)?.selected),
      isCurrent: (date) => now !== undefined && isSamePeriod(date, now, input.period()),
    });
    return first ?? (input.period() === "quarter" ? undefined : now);
  });
}
