import { invalidDate } from "#/src/internal-values.ts";
import { toDateString } from "#/src/to-date-string.ts";
import {
  type DatePickerType,
  type DatePickerValue,
  type DatesRangeValue,
  type DateStringValue,
  type DateValue,
} from "#/src/types.ts";

type DatesByType<Value, Missing = never> = {
  [Type in DatePickerType]: {
    readonly type: Type;
    readonly value: DatePickerValue<Type, Value> | Missing;
  };
}[DatePickerType];

export type SelectedDates = DatesByType<DateStringValue>;

export type WriteDate = (date: NonNullable<DateValue>) => DateStringValue;

function writtenDate(date: DateValue | undefined, write: WriteDate): DateStringValue | null {
  if (date === null || date === undefined || date === "") return null;
  const text = write(date);
  return text === invalidDate ? null : text;
}

export function selectedDates(
  given: DatesByType<DateValue, undefined>,
  write: WriteDate = toDateString,
): SelectedDates {
  switch (given.type) {
    case "default":
      return { type: given.type, value: writtenDate(given.value, write) };
    case "multiple":
      return {
        type: given.type,
        value: (given.value ?? []).flatMap((date) => writtenDate(date, write) ?? []),
      };
    case "range":
      return {
        type: given.type,
        value: [writtenDate(given.value?.[0], write), writtenDate(given.value?.[1], write)],
      };
  }
}

const isSeveral = (
  value: DatePickerValue<DatePickerType> | undefined,
): value is DateValue[] | DatesRangeValue => Array.isArray(value);

export function datesOf(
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
        { type, value: isSeveral(value) ? [value[0] ?? null, value[1] ?? null] : [null, null] },
        write,
      );
  }
}

export function pickedStart(selected: SelectedDates): DateStringValue | null {
  return selected.type === "range" && selected.value[1] === null ? selected.value[0] : null;
}

export function writeStart(startOf: (date: DateStringValue) => DateStringValue): WriteDate {
  return (date) => startOf(toDateString(date));
}

export function inDateOrder(selected: SelectedDates): SelectedDates {
  return selected.type === "multiple"
    ? { type: selected.type, value: selected.value.toSorted() }
    : selected;
}
