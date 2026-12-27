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
import { createMonthPickerInput } from "#/src/create-month-picker-input.ts";
import { MonthPicker } from "#/src/MonthPicker.tsx";
import {
  keptOffTheInput,
  pickerInputDefaults,
  PickerInputRoot,
  type PickerInputRootSettings,
  type PickerInputSettings,
  pickerInputClasses,
} from "#/src/internal-picker-input.tsx";
import type { PickerSettings, MonthsSettings } from "#/src/internal-picker-settings.ts";
import { PickerInputBase } from "#/src/PickerInputBase.tsx";
import type { DatePickerType } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

export type MonthPickerInputProps<Type extends DatePickerType = "default"> = ElementProps<
  "button",
  typeof styles,
  Omit<MonthsSettings, "static" | "controller" | "size"> &
    PickerSettings<Type> &
    PickerInputSettings & {
      /** Not taken: the value is the content. */
      children?: never;
    },
  Exclude<
    | keyof typeof InputBase.classes
    | keyof typeof PickerInputBase.classes
    | keyof typeof MonthPicker.classes,
    "root"
  >
>;

const defaults = defaultsOf<MonthPickerInputProps<DatePickerType>>(
  "MonthPickerInput",
  inputFamily,
)({ ...pickerInputDefaults, valueFormat: "MMMM YYYY" });

const parts = { ...PickerInputBase.classes, ...MonthPicker.classes };

/** An input that shows a month, several months or a range of months, and opens a `MonthPicker` to pick them. */
export function MonthPickerInput<Type extends DatePickerType = "default">(
  rawProps: MonthPickerInputProps<Type>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("MonthPickerInput", styles, props, {
    keep: keptOffTheInput<MonthPickerInputProps<Type>>(),
    wraps: Object.keys(parts),
  });
  return (
    <PickerInputRoot
      root={root}
      settings={props as PickerInputRootSettings}
      picker={MonthPicker}
      create={createMonthPickerInput}
    />
  );
}

MonthPickerInput.classes = pickerInputClasses("MonthPickerInput", parts);
MonthPickerInput.extend = extend<MonthPickerInputProps<DatePickerType>>;
MonthPickerInput.withProps = withProps(MonthPickerInput);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    MonthPickerInput: MonthPickerInputProps<DatePickerType>;
  }
}
