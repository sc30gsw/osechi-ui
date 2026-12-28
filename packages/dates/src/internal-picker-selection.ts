import type { CalendarController } from "#/src/create-calendar.ts";
import { createEffect, createMemo, createSignal, onFlush, untrack } from "solid-js";
import type { Period } from "#/src/internal-periods.ts";
import type { PickerSettings } from "#/src/internal-picker-settings.ts";
import {
  selectedDates,
  type SelectedDates,
  type WriteDate,
} from "#/src/internal-selected-dates.ts";
import { type Selection, selectionAfter, type SelectionEvent } from "#/src/internal-selection.ts";
import { dateMarks } from "#/src/internal-selection-marks.ts";
import { createStagedValue } from "#/src/internal-staged-value.ts";
import type {
  CalendarLevel,
  DatePickerType,
  DatePickerValue,
  DateStringValue,
  DatesRangeValue,
  DateValue,
} from "#/src/types.ts";

const isSeveral = (
  value: DatePickerValue<DatePickerType> | undefined,
): value is DateValue[] | DatesRangeValue => Array.isArray(value);

function datesOf(
  type: DatePickerType,
  value: DatePickerValue<DatePickerType> | undefined,
  write?: WriteDate,
): SelectedDates {
  switch (type) {
    case "default":
      return selectedDates({ type, value: isSeveral(value) ? null : value }, write);
    case "multiple":
      return selectedDates({ type, value: isSeveral(value) ? value : [] }, write);
    case "range":
      return selectedDates(
        {
          type,
          value: isSeveral(value) ? [value[0] ?? null, value[1] ?? null] : [null, null],
        },
        write,
      );
  }
}

function isSameSelection(before: Selection | undefined, after: Selection): boolean {
  return before?.selected === after.selected && before.hovered === after.hovered;
}

export function createPickerSelection(
  props: PickerSettings<DatePickerType> & { readonly type: DatePickerType },
  period: Period,
  writes: { readonly value?: WriteDate; readonly preset?: WriteDate } = {},
) {
  const given = createMemo(() =>
    props.value === undefined ? undefined : datesOf(props.type, props.value, writes.value),
  );
  const first = () => datesOf(props.type, props.defaultValue, writes.value);
  const held = createStagedValue<SelectedDates>({
    value: given,
    defaultValue: first,
    finalValue: first,
    onChange: ({ value }) => props.onChange?.(value),
  });
  const ofThisType = (selected: SelectedDates) =>
    selected.type === props.type ? selected : first();
  const selected = createMemo(() => ofThisType(held.value()));
  const [selection, setSelection] = createSignal<Selection>(
    (before) =>
      selectionAfter(
        before ?? { selected: selected(), hovered: null },
        { kind: "receive", selected: selected() },
        { period },
      ).selection,
    { equals: isSameSelection },
  );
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
  const take = (event: SelectionEvent) => {
    const step = untrack(() =>
      selectionAfter({ selected: ofThisType(held.latest()), hovered: selection().hovered }, event, {
        period,
        allowDeselect: props.allowDeselect,
        allowSingleDateInRange: props.allowSingleDateInRange,
      }),
    );
    setSelection(step.selection);
    if (step.requested) held.ask(step.requested);
  };
  return {
    pick: (date: DateStringValue) => {
      take({ kind: "pick", date });
    },
    hover: (date: DateStringValue) => {
      take({ kind: "hover", date });
    },
    leave: () => {
      take({ kind: "leave" });
    },
    choose: (
      value: DatePickerValue<DatePickerType>,
      calendar: CalendarController,
      level: CalendarLevel,
    ) => {
      const dates = datesOf(
        untrack(() => props.type),
        value,
        writes.preset,
      );
      const [firstDate = null] = [dates.value].flat();
      if (dates.type === "multiple" && firstDate === null) return;
      if (firstDate !== null) calendar.setDate(firstDate);
      calendar.setLevel(level);
      take({ kind: "preset", selected: datesOf(dates.type, dates.value, writes.value) });
    },
    marksOf: (date: DateStringValue) => {
      const { autofocus, ...marks } = dateMarks(selection(), date, period);
      return { ...marks, "data-autofocus": autofocus || undefined };
    },
    single: () => {
      const dates = selected();
      return dates.type === "default" ? dates.value : null;
    },
  };
}
