import * as stylex from "@stylexjs/stylex";
import type { CheckboxIconComponent, CheckboxSize, CheckboxVariant } from "#/src/checkbox-types.ts";
import { checkboxIndicatorVariables } from "#/src/CheckboxIndicator.variables.ts";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";

const styles = stylex.create({
  root: { display: "flex" },
  icon: { display: "block" },
});

const variantsOfIndicator = [
  "filled",
  "outline",
  "light",
] as const satisfies readonly CheckboxVariant[];

export type CheckboxIndicatorProps = ElementProps<
  "div",
  typeof styles,
  ColorProps<CheckboxVariant> & {
    size?: VariableProp<typeof checkboxIndicatorVariables, "checkbox-indicator-size", CheckboxSize>;
    radius?: VariableProp<typeof checkboxIndicatorVariables, "checkbox-indicator-radius">;
    iconColor?: VariableProp<typeof checkboxIndicatorVariables, "checkbox-indicator-icon-color">;
    icon?: CheckboxIconComponent;
    checked?: boolean;
    indeterminate?: boolean;
    disabled?: boolean;
    children?: never;
  }
>;

const defaults = defaultsOf<CheckboxIndicatorProps>(checkboxIndicatorVariables)({
  variant: "filled",
});

export function CheckboxIndicator(rawProps: CheckboxIndicatorProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(checkboxIndicatorVariables, styles, props, {
    keep: ["size", "icon", "checked", "indeterminate", "disabled", "children"],
    variables: {
      "checkbox-indicator-icon-color": "iconColor",
      "checkbox-indicator-radius": "radius",
      "checkbox-indicator-size": () => undefined,
    },
    color: { variants: variantsOfIndicator, default: "filled" } satisfies ColorOption,
  });
  return (
    <div {...root}>
      <span {...part("icon")} />
    </div>
  );
}

CheckboxIndicator.classes = {
  root: stableClass("CheckboxIndicator", "root"),
  icon: stableClass("CheckboxIndicator", "icon"),
};
CheckboxIndicator.extend = extend<CheckboxIndicatorProps>;
CheckboxIndicator.withProps = withProps(CheckboxIndicator);
