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
import { quarterPickerVariables } from "#/src/QuarterPicker.variables.ts";
import type { YearsPart } from "#/src/internal-carrier-contexts.tsx";
import { defaultLabelFormats } from "#/src/internal-labels.ts";
import {
  keptOffThePicker,
  PickerRoot,
  presetSizeOf,
  type SettingsOfAQuarterPicker,
  wrappedByAPicker,
} from "#/src/internal-picker.tsx";
import { pickerStyles } from "#/src/internal-picker-styles.tsx";
import { quartersParts, pickerClasses, yearsParts } from "#/src/internal-picker-classes.ts";
import type { QuartersSettings, PickerSettings } from "#/src/internal-picker-settings.ts";
import type { DatePickerType } from "#/src/types.ts";

const styles = {
  root: pickerStyles.root,
  quartersList: pickerStyles.quartersList,
  quartersListRow: pickerStyles.quartersListRow,
  quartersListCell: pickerStyles.quartersListCell,
  quartersListControl: pickerStyles.quartersListControl,
  quarterPickerRoot: pickerStyles.box,
  presetsList: pickerStyles.presetsList,
  presetButton: pickerStyles.presetButton,
};

export type QuarterPickerProps<Type extends DatePickerType = "default"> = ElementProps<
  "div",
  typeof styles,
  QuartersSettings &
    PickerSettings<Type> & {
      /** Not taken: the picker is there to be used. `Calendar` takes it. */
      static?: never;
      /** Not taken: the pages are the content. */
      children?: never;
    },
  YearsPart
>;

const defaults = defaultsOf<QuarterPickerProps<DatePickerType>>("QuarterPicker")({
  quartersListFormat: defaultLabelFormats.quarterControl,
  type: "default",
});

const rootVariables = rootVariablesOf(quarterPickerVariables, defaults, {
  variables: { "picker-control-size": presetSizeOf },
});

export function QuarterPicker<Type extends DatePickerType = "default">(
  rawProps: QuarterPickerProps<Type>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(quarterPickerVariables, styles, props, {
    drawnByComponents: ["quartersListControl"],
    keep: keptOffThePicker<QuarterPickerProps<Type>>(),
    wraps: wrappedByAPicker,
    outerPart: () => (props.presets ? "quarterPickerRoot" : undefined),
    ...rootVariables,
    mod: () => sizeMod(props.size),
  });
  return (
    <PickerRoot
      root={root}
      settings={props as SettingsOfAQuarterPicker}
      period="quarter"
      parts={part}
    />
  );
}

QuarterPicker.classes = pickerClasses("QuarterPicker", [
  ...yearsParts,
  ...quartersParts,
  "quarterPickerRoot",
]);
QuarterPicker.varsResolver = varsResolverOf(quarterPickerVariables, defaults, rootVariables);
QuarterPicker.extend = extend<QuarterPickerProps<DatePickerType>>;
QuarterPicker.withProps = withProps(QuarterPicker);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    QuarterPicker: QuarterPickerProps<DatePickerType>;
  }
}
