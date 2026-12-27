import type { JSX } from "@solidjs/web";
import { selectedDates } from "#/src/internal-selected-dates.ts";
import { toDateString } from "#/src/to-date-string.ts";
import { toDateTimeString } from "#/src/to-date-time-string.ts";
import type { DatePickerType, DatePickerValue } from "#/src/types.ts";

/** `type` says how much is picked, and `value` is the dates to send: one for `default`, a list for `multiple`, the start and the end for `range`. */
type PickedDates = {
  [Type in DatePickerType]: { type: Type; value: DatePickerValue<Type> | undefined };
}[DatePickerType];

export type HiddenDatesInputProps = PickedDates & {
  /** The name the form sends the dates under. Without it the form sends nothing. */
  name?: string;
  /** The `id` of the form, when the input is outside of it. */
  form?: string;
  /** Sends each date with its time, as `YYYY-MM-DD HH:mm:ss`. */
  withTime?: boolean;
};

function sentText(props: HiddenDatesInputProps): string {
  const selected = selectedDates(props, props.withTime ? toDateTimeString : toDateString);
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

/** Sends picked dates with a form, as `YYYY-MM-DD`. Several dates are parted by `, ` and the two of a range by ` – `. Nothing picked sends an empty text. */
export function HiddenDatesInput(props: HiddenDatesInputProps): JSX.Element {
  return <input type="hidden" value={sentText(props)} name={props.name} form={props.form} />;
}
