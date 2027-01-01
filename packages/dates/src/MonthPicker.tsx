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
import { monthPickerVariables } from "#/src/MonthPicker.variables.ts";
import type { MonthsListPart, YearsPart } from "#/src/internal-carrier-contexts.tsx";
import {
  keptOffThePicker,
  PickerRoot,
  presetSizeOf,
  type SettingsOfAPicker,
  wrappedByAPicker,
} from "#/src/internal-picker.tsx";
import { pickerStyles } from "#/src/internal-picker-styles.tsx";
import { monthsParts, pickerClasses, yearsParts } from "#/src/internal-picker-classes.ts";
import type { MonthsSettings, PickerSettings } from "#/src/internal-picker-settings.ts";
import type { DatePickerType } from "#/src/types.ts";

const styles = {
  root: pickerStyles.root,
  monthPickerRoot: pickerStyles.box,
  presetsList: pickerStyles.presetsList,
  presetButton: pickerStyles.presetButton,
};

export type MonthPickerProps<Type extends DatePickerType = "default"> = ElementProps<
  "div",
  typeof styles,
  MonthsSettings &
    PickerSettings<Type> & {
      /** Not taken: the picker is there to be used. `Calendar` takes it. */
      static?: never;
      /** Not taken: the pages are the content. */
      children?: never;
    },
  YearsPart | MonthsListPart
>;

const defaults = defaultsOf<MonthPickerProps<DatePickerType>>("MonthPicker")({
  type: "default",
});

const rootVariables = rootVariablesOf(monthPickerVariables, defaults, {
  variables: { "picker-control-size": presetSizeOf },
});

export function MonthPicker<Type extends DatePickerType = "default">(
  rawProps: MonthPickerProps<Type>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(monthPickerVariables, styles, props, {
    keep: keptOffThePicker<MonthPickerProps<Type>>(),
    wraps: wrappedByAPicker,
    outerPart: () => (props.presets ? "monthPickerRoot" : undefined),
    ...rootVariables,
    mod: () => sizeMod(props.size),
  });
  return (
    <PickerRoot root={root} settings={props as SettingsOfAPicker} period="month" parts={part} />
  );
}

MonthPicker.classes = pickerClasses("MonthPicker", [
  ...yearsParts,
  ...monthsParts,
  "monthPickerRoot",
]);
MonthPicker.varsResolver = varsResolverOf(monthPickerVariables, defaults, rootVariables);
MonthPicker.extend = extend<MonthPickerProps<DatePickerType>>;
MonthPicker.withProps = withProps(MonthPicker);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    MonthPicker: MonthPickerProps<DatePickerType>;
  }
}
