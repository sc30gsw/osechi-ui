import { type DateStringValue } from "#/src/types.ts";

type TabOrderInput = {
  readonly dates: readonly DateStringValue[];
  readonly isDisabled: (date: DateStringValue) => boolean;
  readonly isSelected: (date: DateStringValue) => boolean;
  readonly isCurrent: (date: DateStringValue) => boolean;
};

export function dateInTabOrder(input: TabOrderInput): DateStringValue | undefined {
  const enabled = input.dates.filter((date) => !input.isDisabled(date));
  return enabled.find(input.isSelected) ?? enabled.find(input.isCurrent) ?? enabled[0];
}
