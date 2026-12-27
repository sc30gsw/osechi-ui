import type { JSX } from "@solidjs/web";
import { datesOf } from "#/src/internal-selected-dates.ts";
import { toDateString } from "#/src/to-date-string.ts";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import type { DatePickerType, DatePickerValue } from "#/src/types.ts";

type PickedDates = {
  [Type in DatePickerType]: {
    /** How much is picked: one date, any number of dates, or a range. */
    type: Type;
    /** The dates to send. */
    value: DatePickerValue<Type> | undefined;
  };
}[DatePickerType];

export type HiddenDatesInputProps = PickedDates & {
  /** The name the form sends the dates under. Without it the form leaves them out. */
  name?: string;
  /** The `id` of the form, when the input is outside of it. */
  form?: string;
  /** Sends each date with its time, as `YYYY-MM-DD HH:mm:ss`. A date without a time gets midnight. */
  withTime?: boolean;
};

function sentText(props: HiddenDatesInputProps): string {
  const selected = datesOf(
    props.type,
    props.value,
    props.withTime ? toDateTimeString : toDateString,
  );
  switch (selected.type) {
    case "default":
      return selected.value ?? "";
    case "multiple":
      return selected.value.join(", ");
    case "range":
      return selected.value[0] === null
        ? ""
        : `${selected.value[0]} – ${selected.value[1] ?? ""}`.trimEnd();
  }
}

/** Sends picked dates with a form as text: `2026-03-14`, `2026-03-14, 2026-03-20` for several, and `2026-03-14 – 2026-03-20` for a range, which ends after the dash while it has no end. No date, and a range without a start, send an empty text. */
export function HiddenDatesInput(props: HiddenDatesInputProps): JSX.Element {
  return <input type="hidden" value={sentText(props)} name={props.name} form={props.form} />;
}
