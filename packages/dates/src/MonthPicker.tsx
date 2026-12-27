import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  sizeMod,
  withDefaults,
  withProps,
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
import { presetStyles } from "#/src/internal-picker-presets.tsx";
import { monthsParts, pickerClasses, yearsParts } from "#/src/internal-picker-classes.ts";
import type { MonthsSettings, PickerSettings } from "#/src/internal-picker-settings.ts";
import type { DatePickerType } from "#/src/types.ts";

const styles = {
  root: presetStyles.root,
  monthPickerRoot: presetStyles.box,
  presetsList: presetStyles.presetsList,
  presetButton: presetStyles.presetButton,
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

export function MonthPicker<Type extends DatePickerType = "default">(
  rawProps: MonthPickerProps<Type>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(monthPickerVariables, styles, props, {
    keep: keptOffThePicker<MonthPickerProps<Type>>(),
    wraps: wrappedByAPicker,
    outerPart: () => (props.presets === undefined ? undefined : "monthPickerRoot"),
    variables: { "picker-control-size": presetSizeOf },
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
MonthPicker.extend = extend<MonthPickerProps<DatePickerType>>;
MonthPicker.withProps = withProps(MonthPicker);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    MonthPicker: MonthPickerProps<DatePickerType>;
  }
}
