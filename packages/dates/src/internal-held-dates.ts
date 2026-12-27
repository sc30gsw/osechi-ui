import { createEffect, createMemo, onFlush } from "solid-js";
import type { PickerSettings } from "#/src/internal-picker-settings.ts";
import { datesOf, type SelectedDates, type WriteDate } from "#/src/internal-selected-dates.ts";
import { createStagedValue } from "#/src/internal-staged-value.ts";
import type { DatePickerType } from "#/src/types.ts";

export function createHeldDates(
  props: Pick<PickerSettings<DatePickerType>, "value" | "defaultValue" | "onChange"> & {
    readonly type: DatePickerType;
  },
  write?: WriteDate,
) {
  const given = createMemo(() =>
    props.value === undefined ? undefined : datesOf(props.type, props.value, write),
  );
  const first = () => datesOf(props.type, props.defaultValue, write);
  const held = createStagedValue<SelectedDates>({
    value: given,
    defaultValue: first,
    finalValue: first,
    onChange: ({ value }) => props.onChange?.(value),
  });
  const ofThisType = (selected: SelectedDates) =>
    selected.type === props.type ? selected : first();
  const selected = createMemo(() => ofThisType(held.value()));
  const type = createMemo(() => props.type);
  createEffect(type, (_, before) => {
    if (before === undefined) return undefined;
    let isCurrent = true;
    onFlush(() => {
      const isOfThisType = held.latest().type === props.type;
      if (isCurrent && !isOfThisType && !held.controlled()) held.ask(first());
    });
    return () => {
      isCurrent = false;
    };
  });
  return {
    selected,
    latest: () => ofThisType(held.latest()),
    ask: held.ask,
  };
}
