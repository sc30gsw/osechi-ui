import * as stylex from "@stylexjs/stylex";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import type { CheckboxValue } from "#/src/checkbox-types.ts";
import { checkboxCardVariables } from "#/src/CheckboxCard.variables.ts";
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
  root: { display: "block" },
});

export type CheckboxCardProps = ElementProps<
  "button",
  typeof styles,
  {
    checked?: boolean;
    defaultChecked?: boolean;
    onChange?: (checked: boolean) => void;
    indeterminate?: boolean;
    withBorder?: boolean;
    radius?: VariableProp<typeof checkboxCardVariables, "card-radius">;
    value?: Exclude<CheckboxValue, boolean>;
    type?: never;
  }
>;

const defaults = defaultsOf<CheckboxCardProps>(checkboxCardVariables)({ withBorder: true });

export function CheckboxCard(rawProps: CheckboxCardProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(checkboxCardVariables, styles, props, {
    keep: ["checked", "defaultChecked", "onChange", "indeterminate", "withBorder", "value", "type"],
    variables: { "card-radius": "radius" },
  });
  return <button {...root} {...buttonAttributes({ component: "button" }, undefined)} />;
}

CheckboxCard.classes = { root: stableClass("CheckboxCard", "root") };
CheckboxCard.extend = extend<CheckboxCardProps>;
CheckboxCard.withProps = withProps(CheckboxCard);
