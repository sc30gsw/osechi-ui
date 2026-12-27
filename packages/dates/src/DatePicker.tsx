import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  sizeMod,
  withDefaults,
  withProps,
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
import { presetStyles } from "#/src/internal-picker-presets.tsx";
import {
  daysParts,
  monthsParts,
  pickerClasses,
  yearsParts,
} from "#/src/internal-picker-classes.ts";
import type { PickerSettings } from "#/src/internal-picker-settings.ts";
import type { DatePickerType } from "#/src/types.ts";

const styles = {
  root: presetStyles.root,
  datePickerRoot: presetStyles.box,
  presetsList: presetStyles.presetsList,
  presetButton: presetStyles.presetButton,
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

export function DatePicker<Type extends DatePickerType = "default">(
  rawProps: DatePickerProps<Type>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(datePickerVariables, styles, props, {
    keep: keptOffThePicker<DatePickerProps<Type>>(),
    wraps: wrappedByAPicker,
    outerPart: () => (props.presets === undefined ? undefined : "datePickerRoot"),
    variables: { "picker-control-size": presetSizeOf },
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
DatePicker.extend = extend<DatePickerProps<DatePickerType>>;
DatePicker.withProps = withProps(DatePicker);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DatePicker: DatePickerProps<DatePickerType>;
  }
}
