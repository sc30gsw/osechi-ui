import { isSamePeriod, type Period } from "#/src/internal-periods.ts";
import { pickedStart, type SelectedDates } from "#/src/internal-selected-dates.ts";
import { type DatesRangeValue, type DateStringValue } from "#/src/types.ts";

export type Selection = {
  readonly selected: SelectedDates;
  readonly hovered: DateStringValue | null;
};

export type SelectionRules = {
  readonly period: Period;
  readonly allowDeselect?: boolean;
  readonly allowSingleDateInRange?: boolean;
};

export type SelectionEvent =
  | { readonly kind: "pick"; readonly date: DateStringValue }
  | { readonly kind: "hover"; readonly date: DateStringValue }
  | { readonly kind: "leave" }
  | { readonly kind: "preset"; readonly selected: SelectedDates }
  | { readonly kind: "receive"; readonly selected: SelectedDates };

type SelectionStep = { readonly selection: Selection; readonly requested?: SelectedDates };

function rangeAfter(
  start: DateStringValue | null,
  date: DateStringValue,
  rules: SelectionRules,
): DatesRangeValue<DateStringValue> {
  if (start === null) return [date, null];
  if (isSamePeriod(start, date, rules.period) && !rules.allowSingleDateInRange) {
    return [null, null];
  }
  return date < start ? [date, start] : [start, date];
}

function toggled(
  dates: readonly DateStringValue[],
  date: DateStringValue,
  period: Period,
): DateStringValue[] {
  const others = dates.filter((each) => !isSamePeriod(each, date, period));
  return others.length < dates.length ? others : dates.concat(date);
}

function datesAfter(
  selected: SelectedDates,
  date: DateStringValue,
  rules: SelectionRules,
): SelectedDates {
  switch (selected.type) {
    case "range":
      return { type: selected.type, value: rangeAfter(pickedStart(selected), date, rules) };
    case "multiple":
      return { type: selected.type, value: toggled(selected.value, date, rules.period) };
    case "default":
      return {
        type: selected.type,
        value:
          rules.allowDeselect &&
          selected.value !== null &&
          isSamePeriod(selected.value, date, rules.period)
            ? null
            : date,
      };
  }
}

function withHoverEnded(selection: Selection): Selection {
  return selection.selected.type === "range"
    ? { selected: selection.selected, hovered: null }
    : selection;
}

function isWholeOrEmptyRange(selected: SelectedDates): boolean {
  return selected.type === "range" && (selected.value[0] === null) === (selected.value[1] === null);
}

export function selectionAfter(
  selection: Selection,
  event: SelectionEvent,
  rules: SelectionRules,
): SelectionStep {
  switch (event.kind) {
    case "pick":
      return {
        selection: withHoverEnded(selection),
        requested: datesAfter(selection.selected, event.date, rules),
      };
    case "hover":
      return {
        selection:
          pickedStart(selection.selected) === null
            ? selection
            : { selected: selection.selected, hovered: event.date },
      };
    case "leave":
      return { selection: withHoverEnded(selection) };
    case "preset":
      return event.selected.type === "multiple" && event.selected.value.length === 0
        ? { selection }
        : { selection, requested: event.selected };
    case "receive":
      return {
        selection: {
          selected: event.selected,
          hovered: isWholeOrEmptyRange(event.selected) ? null : selection.hovered,
        },
      };
  }
}
