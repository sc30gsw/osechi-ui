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
import { createYearPickerInput } from "#/src/create-year-picker-input.ts";
import { YearPicker } from "#/src/YearPicker.tsx";
import {
  keptOffTheInput,
  pickerInputDefaults,
  PickerInputRoot,
  type PickerInputRootSettings,
  type PickerInputSettings,
  pickerInputClasses,
} from "#/src/internal-picker-input.tsx";
import type { PickerSettings, YearsSettings } from "#/src/internal-picker-settings.ts";
import { PickerInputBase } from "#/src/PickerInputBase.tsx";
import type { DatePickerType } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

export type YearPickerInputProps<Type extends DatePickerType = "default"> = ElementProps<
  "button",
  typeof styles,
  Omit<YearsSettings, "static" | "controller" | "size"> &
    PickerSettings<Type> &
    PickerInputSettings & {
      /** Not taken: the value is the content. */
      children?: never;
    },
  Exclude<
    | keyof typeof InputBase.classes
    | keyof typeof PickerInputBase.classes
    | keyof typeof YearPicker.classes,
    "root"
  >
>;

const defaults = defaultsOf<YearPickerInputProps<DatePickerType>>(
  "YearPickerInput",
  inputFamily,
)({ ...pickerInputDefaults, valueFormat: "YYYY" });

const parts = { ...PickerInputBase.classes, ...YearPicker.classes };

/** An input that shows a year, several years or a range of years, and opens a `YearPicker` to pick them. */
export function YearPickerInput<Type extends DatePickerType = "default">(
  rawProps: YearPickerInputProps<Type>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("YearPickerInput", styles, props, {
    keep: keptOffTheInput<YearPickerInputProps<Type>>(),
    wraps: Object.keys(parts),
  });
  return (
    <PickerInputRoot
      root={root}
      settings={props as PickerInputRootSettings}
      picker={YearPicker}
      create={createYearPickerInput}
    />
  );
}

YearPickerInput.classes = pickerInputClasses("YearPickerInput", parts);
YearPickerInput.extend = extend<YearPickerInputProps<DatePickerType>>;
YearPickerInput.withProps = withProps(YearPickerInput);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    YearPickerInput: YearPickerInputProps<DatePickerType>;
  }
}
