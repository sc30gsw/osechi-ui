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
  const ofThisType = (selected: SelectedDates) => {
    if (selected.type !== props.type) return first();
    const isWritten = [selected.value]
      .flat()
      .every((date) => date === null || write === undefined || write(date) === date);
    return isWritten ? selected : datesOf(selected.type, selected.value, write);
  };
  const selected = createMemo(() => ofThisType(held.value()));
  const type = createMemo(() => props.type);
  const askInTheNewShape = () => {
    if (held.latest().type !== props.type && !held.controlled()) held.ask(first());
  };
  createEffect(type, (_, before) => {
    if (before === undefined) return undefined;
    let isCurrent = true;
    onFlush(() => {
      if (isCurrent) askInTheNewShape();
    });
    return () => {
      isCurrent = false;
    };
  });
  return {
    selected,
    latest: () => ofThisType(held.latest()),
    ask: held.ask,
    controlled: held.controlled,
  };
}
