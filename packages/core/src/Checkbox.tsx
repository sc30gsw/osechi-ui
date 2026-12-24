import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { checkboxVariables } from "#/src/Checkbox.variables.ts";
import type { CheckboxIconComponent, CheckboxSize, CheckboxVariant } from "#/src/checkbox-types.ts";
import { CheckboxCard } from "#/src/CheckboxCard.tsx";
import { CheckboxGroup } from "#/src/CheckboxGroup.tsx";
import { CheckboxIndicator } from "#/src/CheckboxIndicator.tsx";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import type { InputDivProps } from "#/src/input-field-props.ts";
import type { InputWrapperPart } from "#/src/input-wrapper-context.ts";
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
  body: { display: "flex" },
  inner: { position: "relative" },
  input: { display: "block" },
  icon: { position: "absolute" },
  labelWrapper: { display: "block" },
  label: { display: "block" },
});

const variantsOfCheckbox = [
  "filled",
  "outline",
  "light",
] as const satisfies readonly CheckboxVariant[];

export type CheckboxProps = ElementProps<
  "input",
  typeof styles,
  ColorProps<CheckboxVariant> & {
    size?: VariableProp<typeof checkboxVariables, "checkbox-size", CheckboxSize>;
    radius?: VariableProp<typeof checkboxVariables, "checkbox-radius">;
    iconColor?: VariableProp<typeof checkboxVariables, "checkbox-icon-color">;
    icon?: CheckboxIconComponent;
    label?: JSX.Element;
    labelPosition?: "left" | "right";
    description?: JSX.Element;
    error?: JSX.Element;
    withErrorStyles?: boolean;
    checked?: boolean;
    defaultChecked?: boolean;
    indeterminate?: boolean;
    readOnly?: boolean;
    readonly?: never;
    type?: never;
    children?: never;
    disabled?: boolean;
    wrapperProps?: InputDivProps;
    rootRef?: (element: HTMLDivElement) => void;
  },
  Extract<InputWrapperPart, "description" | "error">
>;

const defaults = defaultsOf<CheckboxProps>(checkboxVariables)({
  labelPosition: "right",
  variant: "filled",
  withErrorStyles: true,
});

export function Checkbox(rawProps: CheckboxProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(checkboxVariables, styles, props, {
    control: "input",
    keep: [
      "size",
      "icon",
      "label",
      "labelPosition",
      "description",
      "error",
      "withErrorStyles",
      "checked",
      "defaultChecked",
      "indeterminate",
      "readOnly",
      "readonly",
      "type",
      "children",
      "disabled",
      "wrapperProps",
      "rootRef",
    ],
    variables: {
      "checkbox-icon-color": "iconColor",
      "checkbox-label-size": () => undefined,
      "checkbox-radius": "radius",
      "checkbox-size": () => undefined,
    },
    color: { variants: variantsOfCheckbox, default: "filled" } satisfies ColorOption,
  });
  return (
    <div {...root}>
      <div {...part("body")}>
        <div {...part("inner")}>
          <input {...part("input")} type="checkbox" />
          <span {...part("icon")} />
        </div>
        <div {...part("labelWrapper")}>
          <label {...part("label")}>{props.label}</label>
        </div>
      </div>
    </div>
  );
}

Checkbox.Group = CheckboxGroup;
Checkbox.Card = CheckboxCard;
Checkbox.Indicator = CheckboxIndicator;
Checkbox.classes = {
  root: stableClass("Checkbox", "root"),
  body: stableClass("Checkbox", "body"),
  inner: stableClass("Checkbox", "inner"),
  input: stableClass("Checkbox", "input"),
  icon: stableClass("Checkbox", "icon"),
  labelWrapper: stableClass("Checkbox", "labelWrapper"),
  label: stableClass("Checkbox", "label"),
  description: stableClass("Checkbox", "description"),
  error: stableClass("Checkbox", "error"),
};
Checkbox.extend = extend<CheckboxProps>;
Checkbox.withProps = withProps(Checkbox);
