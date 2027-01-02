import { inOnePress } from "@osechi/core/authoring";
import type { CalendarController } from "#/src/create-calendar.ts";
import { createSignal, untrack } from "solid-js";
import type { Period } from "#/src/internal-periods.ts";
import type { PickerSettings } from "#/src/internal-picker-settings.ts";
import { createHeldDates } from "#/src/internal-held-dates.ts";
import type { TakesAPreset } from "#/src/internal-preset-chosen.tsx";
import { datesOf, type WriteDate } from "#/src/internal-selected-dates.ts";
import { type Selection, selectionAfter, type SelectionEvent } from "#/src/internal-selection.ts";
import { dateMarks } from "#/src/internal-selection-marks.ts";
import type {
  CalendarLevel,
  DatePickerType,
  DatePickerValue,
  DateStringValue,
} from "#/src/types.ts";

function isSameSelection(before: Selection | undefined, after: Selection): boolean {
  return before?.selected === after.selected && before.hovered === after.hovered;
}

export function createPickerSelection(
  props: PickerSettings<DatePickerType> & { readonly type: DatePickerType },
  period: Period,
  writes: {
    readonly value?: WriteDate;
    readonly preset?: WriteDate;
    readonly takesPreset?: TakesAPreset | null;
  } = {},
) {
  const held = createHeldDates(props, writes.value);
  const { selected } = held;
  const [selection, setSelection] = createSignal<Selection>(
    (before) =>
      selectionAfter(
        before ?? { selected: selected(), hovered: null },
        { kind: "receive", selected: selected() },
        { period },
      ).selection,
    { equals: isSameSelection },
  );
  const take = (event: SelectionEvent) => {
    const step = untrack(() =>
      selectionAfter({ selected: held.latest(), hovered: selection().hovered }, event, {
        period,
        allowDeselect: props.allowDeselect,
        allowSingleDateInRange: props.allowSingleDateInRange,
      }),
    );
    setSelection(step.selection);
    const { requested } = step;
    if (requested) inOnePress(() => held.ask(requested));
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
      inOnePress(() => {
        if (firstDate !== null) calendar.setDate(firstDate);
        calendar.setLevel(level);
        if (writes.takesPreset) writes.takesPreset(firstDate && ([value].flat()[0] ?? null));
        else take({ kind: "preset", selected: datesOf(dates.type, dates.value, writes.value) });
      });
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
