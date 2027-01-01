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
import { datePickerVariables } from "#/src/DatePicker.variables.ts";
import type { CalendarSettings } from "#/src/internal-calendar-settings.ts";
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
import type { PickerSettings } from "#/src/internal-picker-settings.ts";
import type { DatePickerType } from "#/src/types.ts";

const styles = {
  root: pickerStyles.root,
  datePickerRoot: pickerStyles.box,
  presetsList: pickerStyles.presetsList,
  presetButton: pickerStyles.presetButton,
};

export type DatePickerProps<Type extends DatePickerType = "default"> = ElementProps<
  "div",
  typeof styles,
  Omit<CalendarSettings, "static"> &
    PickerSettings<Type> & {
      /** Not taken: the picker is there to be used. `Calendar` takes it. */
      static?: never;
      /** Not taken: the pages are the content. */
      children?: never;
    },
  LevelPart
>;

const defaults = defaultsOf<DatePickerProps<DatePickerType>>("DatePicker")({
  size: "sm",
  type: "default",
});

const rootVariables = rootVariablesOf(datePickerVariables, defaults, {
  variables: { "picker-control-size": presetSizeOf },
});

export function DatePicker<Type extends DatePickerType = "default">(
  rawProps: DatePickerProps<Type>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(datePickerVariables, styles, props, {
    keep: keptOffThePicker<DatePickerProps<Type>>(),
    wraps: wrappedByAPicker,
    outerPart: () => (props.presets ? "datePickerRoot" : undefined),
    ...rootVariables,
    mod: () => sizeMod(props.size),
  });
  return <PickerRoot root={root} settings={props as SettingsOfAPicker} period="day" parts={part} />;
}

DatePicker.classes = pickerClasses("DatePicker", [
  ...yearsParts,
  ...monthsParts,
  ...daysParts,
  "datePickerRoot",
]);
DatePicker.varsResolver = varsResolverOf(datePickerVariables, defaults, rootVariables);
DatePicker.extend = extend<DatePickerProps<DatePickerType>>;
DatePicker.withProps = withProps(DatePicker);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DatePicker: DatePickerProps<DatePickerType>;
  }
}
