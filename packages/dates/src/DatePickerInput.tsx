import type { InputBase } from "@osechi/core";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  inputFamily,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import * as stylex from "@stylexjs/stylex";
import { createDatePickerInput } from "#/src/create-date-picker-input.ts";
import { DatePicker } from "#/src/DatePicker.tsx";
import type { CalendarSettings } from "#/src/internal-calendar-settings.ts";
import {
  keptOffTheInput,
  pickerInputDefaults,
  PickerInputRoot,
  type PickerInputRootSettings,
  type PickerInputSettings,
  pickerInputClasses,
} from "#/src/internal-picker-input.tsx";
import type { PickerSettings } from "#/src/internal-picker-settings.ts";
import { PickerInputBase } from "#/src/PickerInputBase.tsx";
import type { DatePickerType } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

export type DatePickerInputProps<Type extends DatePickerType = "default"> = ElementProps<
  "button",
  typeof styles,
  Omit<CalendarSettings, "static" | "controller" | "size"> &
    PickerSettings<Type> &
    PickerInputSettings & {
      /** Not taken: the value is the content. */
      children?: never;
    },
  Exclude<
    | keyof typeof InputBase.classes
    | keyof typeof PickerInputBase.classes
    | keyof typeof DatePicker.classes,
    "root"
  >
>;

const defaults = defaultsOf<DatePickerInputProps<DatePickerType>>(
  "DatePickerInput",
  inputFamily,
)({ ...pickerInputDefaults, valueFormat: "MMMM D, YYYY" });

const parts = { ...PickerInputBase.classes, ...DatePicker.classes };

/** An input that shows a date, several dates or a range, and opens a `DatePicker` to pick them. */
export function DatePickerInput<Type extends DatePickerType = "default">(
  rawProps: DatePickerInputProps<Type>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("DatePickerInput", styles, props, {
    keep: keptOffTheInput<DatePickerInputProps<Type>>(),
    wraps: Object.keys(parts),
  });
  return (
    <PickerInputRoot
      root={root}
      settings={props as PickerInputRootSettings}
      picker={DatePicker}
      create={createDatePickerInput}
    />
  );
}

DatePickerInput.classes = pickerInputClasses("DatePickerInput", parts);
DatePickerInput.extend = extend<DatePickerInputProps<DatePickerType>>;
DatePickerInput.withProps = withProps(DatePickerInput);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DatePickerInput: DatePickerInputProps<DatePickerType>;
  }
}
