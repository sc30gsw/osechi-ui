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
import { createQuarterPickerInput } from "#/src/create-quarter-picker-input.ts";
import { QuarterPicker } from "#/src/QuarterPicker.tsx";
import {
  keptOffTheInput,
  pickerInputDefaults,
  PickerInputRoot,
  type PickerInputRootSettings,
  type PickerInputSettings,
  pickerInputClasses,
} from "#/src/internal-picker-input.tsx";
import type { PickerSettings, QuartersSettings } from "#/src/internal-picker-settings.ts";
import { PickerInputBase } from "#/src/PickerInputBase.tsx";
import type { DatePickerType } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

export type QuarterPickerInputProps<Type extends DatePickerType = "default"> = ElementProps<
  "button",
  typeof styles,
  Omit<QuartersSettings, "static" | "controller" | "size"> &
    PickerSettings<Type> &
    PickerInputSettings & {
      /** Not taken: the value is the content. */
      children?: never;
    },
  Exclude<
    | keyof typeof InputBase.classes
    | keyof typeof PickerInputBase.classes
    | keyof typeof QuarterPicker.classes,
    "root"
  >
>;

const defaults = defaultsOf<QuarterPickerInputProps<DatePickerType>>(
  "QuarterPickerInput",
  inputFamily,
)({ ...pickerInputDefaults, valueFormat: "[Q]Q YYYY" });

const parts = { ...PickerInputBase.classes, ...QuarterPicker.classes };

/** An input that shows a quarter, several quarters or a range of quarters, and opens a `QuarterPicker` to pick them. */
export function QuarterPickerInput<Type extends DatePickerType = "default">(
  rawProps: QuarterPickerInputProps<Type>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("QuarterPickerInput", styles, props, {
    keep: keptOffTheInput<QuarterPickerInputProps<Type>>(),
    wraps: Object.keys(parts),
  });
  return (
    <PickerInputRoot
      root={root}
      settings={props as PickerInputRootSettings}
      picker={QuarterPicker}
      create={createQuarterPickerInput}
    />
  );
}

QuarterPickerInput.classes = pickerInputClasses("QuarterPickerInput", parts);
QuarterPickerInput.extend = extend<QuarterPickerInputProps<DatePickerType>>;
QuarterPickerInput.withProps = withProps(QuarterPickerInput);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    QuarterPickerInput: QuarterPickerInputProps<DatePickerType>;
  }
}
