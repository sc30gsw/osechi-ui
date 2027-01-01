import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  sizeMod,
  withDefaults,
  withProps,
  rootVariablesOf,
  varsResolverOf,
} from "@osechi/core/authoring";
import { weekPickerVariables } from "#/src/WeekPicker.variables.ts";
import {
  keptOffThePicker,
  PickerRoot,
  presetSizeOf,
  type SettingsOfAPicker,
  wrappedByAPicker,
} from "#/src/internal-picker.tsx";
import type { LevelPart } from "#/src/internal-carrier-contexts.tsx";
import { pickerStyles } from "#/src/internal-picker-styles.tsx";
import {
  daysParts,
  monthsParts,
  pickerClasses,
  yearsParts,
} from "#/src/internal-picker-classes.ts";
import type { PickerSettings, WeeksSettings } from "#/src/internal-picker-settings.ts";
import type { DatePickerType } from "#/src/types.ts";

const styles = {
  root: pickerStyles.root,
  weekPickerRoot: pickerStyles.box,
  presetsList: pickerStyles.presetsList,
  presetButton: pickerStyles.presetButton,
};

export type WeekPickerProps<Type extends DatePickerType = "default"> = ElementProps<
  "div",
  typeof styles,
  Omit<WeeksSettings, "static"> &
    PickerSettings<Type> & {
      /** Not taken: the picker is there to be used. `Calendar` takes it. */
      static?: never;
      /** Not taken: the pages are the content. */
      children?: never;
    },
  LevelPart
>;

const defaults = defaultsOf<WeekPickerProps<DatePickerType>>("WeekPicker")({
  size: "sm",
  type: "default",
});

const rootVariables = rootVariablesOf(weekPickerVariables, defaults, {
  variables: { "picker-control-size": presetSizeOf },
});

export function WeekPicker<Type extends DatePickerType = "default">(
  rawProps: WeekPickerProps<Type>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(weekPickerVariables, styles, props, {
    keep: keptOffThePicker<WeekPickerProps<Type>>(),
    wraps: wrappedByAPicker,
    outerPart: () => (props.presets ? "weekPickerRoot" : undefined),
    ...rootVariables,
    mod: () => sizeMod(props.size),
  });
  return (
    <PickerRoot root={root} settings={props as SettingsOfAPicker} period="week" parts={part} />
  );
}

WeekPicker.classes = pickerClasses("WeekPicker", [
  ...yearsParts,
  ...monthsParts,
  ...daysParts,
  "weekPickerRoot",
]);
WeekPicker.varsResolver = varsResolverOf(weekPickerVariables, defaults, rootVariables);
WeekPicker.extend = extend<WeekPickerProps<DatePickerType>>;
WeekPicker.withProps = withProps(WeekPicker);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    WeekPicker: WeekPickerProps<DatePickerType>;
  }
}
