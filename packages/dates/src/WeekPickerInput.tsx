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
import { createWeekPickerInput } from "#/src/create-week-picker-input.ts";
import { useDatesContext } from "#/src/dates-provider.tsx";
import { WeekPicker } from "#/src/WeekPicker.tsx";
import {
  keptOffTheInput,
  pickerInputDefaults,
  PickerInputRoot,
  type PickerInputRootSettings,
  type PickerInputSettings,
  pickerInputClasses,
} from "#/src/internal-picker-input.tsx";
import type { PickerSettings, WeeksSettings } from "#/src/internal-picker-settings.ts";
import { weeksText } from "#/src/internal-weeks-text.ts";
import { PickerInputBase } from "#/src/PickerInputBase.tsx";
import type { DatePickerType } from "#/src/types.ts";

const styles = stylex.create({ root: {} });

export type WeekPickerInputProps<Type extends DatePickerType = "default"> = ElementProps<
  "button",
  typeof styles,
  Omit<WeeksSettings, "static" | "controller" | "size"> &
    PickerSettings<Type> &
    PickerInputSettings & {
      /** Not taken: the value is the content. */
      children?: never;
    },
  Exclude<
    | keyof typeof InputBase.classes
    | keyof typeof PickerInputBase.classes
    | keyof typeof WeekPicker.classes,
    "root"
  >
>;

const defaults = defaultsOf<WeekPickerInputProps<DatePickerType>>(
  "WeekPickerInput",
  inputFamily,
)({ ...pickerInputDefaults, valueFormat: "MMM D, YYYY" });

const parts = { ...PickerInputBase.classes, ...WeekPicker.classes };

/** An input that shows a week, several weeks or a range of weeks, and opens a `WeekPicker` to pick them. */
export function WeekPickerInput<Type extends DatePickerType = "default">(
  rawProps: WeekPickerInputProps<Type>,
) {
  const props = withDefaults(defaults, rawProps);
  const context = useDatesContext();
  const { root } = createParts("WeekPickerInput", styles, props, {
    keep: keptOffTheInput<WeekPickerInputProps<Type>>(),
    wraps: Object.keys(parts),
  });
  return (
    <PickerInputRoot
      root={root}
      settings={props as PickerInputRootSettings}
      picker={WeekPicker}
      create={createWeekPickerInput}
      formatter={(input) => weeksText(input, context.getFirstDayOfWeek(props.firstDayOfWeek))}
    />
  );
}

WeekPickerInput.classes = pickerInputClasses("WeekPickerInput", parts);
WeekPickerInput.extend = extend<WeekPickerInputProps<DatePickerType>>;
WeekPickerInput.withProps = withProps(WeekPickerInput);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    WeekPickerInput: WeekPickerInputProps<DatePickerType>;
  }
}
