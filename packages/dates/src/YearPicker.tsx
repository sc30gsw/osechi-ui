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
import { yearPickerVariables } from "#/src/YearPicker.variables.ts";
import type { YearsPart } from "#/src/internal-carrier-contexts.tsx";
import {
  keptOffThePicker,
  PickerRoot,
  presetSizeOf,
  type SettingsOfAPicker,
  wrappedByAPicker,
} from "#/src/internal-picker.tsx";
import { pickerStyles } from "#/src/internal-picker-styles.tsx";
import { pickerClasses, yearsParts } from "#/src/internal-picker-classes.ts";
import type { YearsSettings, PickerSettings } from "#/src/internal-picker-settings.ts";
import type { DatePickerType } from "#/src/types.ts";

const styles = {
  root: pickerStyles.root,
  yearPickerRoot: pickerStyles.box,
  presetsList: pickerStyles.presetsList,
  presetButton: pickerStyles.presetButton,
};

export type YearPickerProps<Type extends DatePickerType = "default"> = ElementProps<
  "div",
  typeof styles,
  YearsSettings &
    PickerSettings<Type> & {
      /** Not taken: the picker is there to be used. `Calendar` takes it. */
      static?: never;
      /** Not taken: the pages are the content. */
      children?: never;
    },
  YearsPart
>;

const defaults = defaultsOf<YearPickerProps<DatePickerType>>("YearPicker")({
  type: "default",
});

const rootVariables = rootVariablesOf(yearPickerVariables, defaults, {
  variables: { "picker-control-size": presetSizeOf },
});

export function YearPicker<Type extends DatePickerType = "default">(
  rawProps: YearPickerProps<Type>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(yearPickerVariables, styles, props, {
    keep: keptOffThePicker<YearPickerProps<Type>>(),
    wraps: wrappedByAPicker,
    outerPart: () => (props.presets ? "yearPickerRoot" : undefined),
    ...rootVariables,
    mod: () => sizeMod(props.size),
  });
  return (
    <PickerRoot root={root} settings={props as SettingsOfAPicker} period="year" parts={part} />
  );
}

YearPicker.classes = pickerClasses("YearPicker", [...yearsParts, "yearPickerRoot"]);
YearPicker.varsResolver = varsResolverOf(yearPickerVariables, defaults, rootVariables);
YearPicker.extend = extend<YearPickerProps<DatePickerType>>;
YearPicker.withProps = withProps(YearPicker);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    YearPicker: YearPickerProps<DatePickerType>;
  }
}
