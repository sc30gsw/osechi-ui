import { pickedStart, type SelectedDates } from "#/src/internal-selected-dates.ts";

export type PickerInputState = {
  readonly value: SelectedDates;
  readonly draft: SelectedDates;
};

export type PickerInputEvent =
  | { readonly kind: "open" | "submit" | "clear" | "dismiss" }
  | { readonly kind: "choose"; readonly dates: SelectedDates };

type PickerInputRules = {
  readonly isDrafting: boolean;
  readonly closeOnChange: boolean;
};

type PickerInputStep = {
  readonly opened?: boolean;
  readonly asked?: SelectedDates;
  readonly draft?: SelectedDates;
};

function noDates(type: SelectedDates["type"]): SelectedDates {
  switch (type) {
    case "default":
      return { type, value: null };
    case "multiple":
      return { type, value: [] };
    case "range":
      return { type, value: [null, null] };
  }
}

const writtenOf = (dates: SelectedDates) => [dates.type, dates.value].flat().join();

export const isSameSelection = (one: SelectedDates, other: SelectedDates): boolean =>
  writtenOf(one) === writtenOf(other);

export function isEmptySelection(dates: SelectedDates): boolean {
  return (Array.isArray(dates.value) ? (dates.value[0] ?? null) : dates.value) === null;
}

function endsThePick(dates: SelectedDates): boolean {
  if (dates.type === "range") return dates.value[0] !== null && dates.value[1] !== null;
  return dates.type === "default";
}

function chosen(dates: SelectedDates, rules: PickerInputRules): PickerInputStep {
  return rules.closeOnChange && endsThePick(dates)
    ? { opened: false, asked: dates }
    : { asked: dates };
}

export function pickerInputAfter(
  state: PickerInputState,
  event: PickerInputEvent,
  rules: PickerInputRules,
): PickerInputStep {
  switch (event.kind) {
    case "open":
      return { opened: true };
    case "dismiss":
      return { opened: false };
    case "clear":
      return chosen(noDates(state.value.type), rules);
    case "choose":
      return rules.isDrafting ? { draft: event.dates } : chosen(event.dates, rules);
    case "submit":
      if (pickedStart(state.draft) !== null) return {};
      return isSameSelection(state.draft, state.value)
        ? { opened: false }
        : { opened: false, asked: state.draft };
  }
}

export function askedAtClose(value: SelectedDates): SelectedDates | undefined {
  return pickedStart(value) === null ? undefined : noDates(value.type);
}
