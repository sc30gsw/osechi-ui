import * as stylex from "@stylexjs/stylex";
import type { ComponentProps, JSX } from "@solidjs/web";
import type { CheckboxSize, CheckboxValue } from "#/src/checkbox-types.ts";
import type { InputDivProps, InputWrapperOwnProps } from "#/src/input-field-props.ts";
import { inputWrapperKeys } from "#/src/input-field-props.ts";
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

const styles = stylex.create({
  root: {
    display: "grid",
    lineHeight: 1.55,
    rowGap: "0.25rem",
  },
});

export type CheckboxGroupProps<Value extends CheckboxValue = CheckboxValue> = ElementProps<
  "div",
  typeof styles,
  InputWrapperOwnProps & {
    value?: readonly Value[];
    defaultValue?: readonly Value[];
    onChange?: (value: Value[]) => void;
    size?: CheckboxSize;
    disabled?: boolean;
    readOnly?: boolean;
    maxSelectedValues?: number;
    name?: string;
    hiddenInputValuesSeparator?: string;
    hiddenInputProps?: ComponentProps<"input">;
    wrapperProps?: InputDivProps;
    id?: string;
    children?: JSX.Element;
  },
  InputWrapperPart
>;

const defaults = defaultsOf<CheckboxGroupProps>("CheckboxGroup")({
  hiddenInputValuesSeparator: ",",
  labelElement: "div",
  required: false,
});

export function CheckboxGroup<Value extends CheckboxValue = string>(
  rawProps: CheckboxGroupProps<Value>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("CheckboxGroup", styles, props, {
    keep: [
      ...inputWrapperKeys,
      "value",
      "defaultValue",
      "onChange",
      "size",
      "disabled",
      "readOnly",
      "maxSelectedValues",
      "name",
      "hiddenInputValuesSeparator",
      "hiddenInputProps",
      "wrapperProps",
      "id",
      "children",
    ],
  });
  return <div {...root}>{props.children}</div>;
}

CheckboxGroup.classes = {
  root: stableClass("CheckboxGroup", "root"),
  label: stableClass("CheckboxGroup", "label"),
  required: stableClass("CheckboxGroup", "required"),
  description: stableClass("CheckboxGroup", "description"),
  error: stableClass("CheckboxGroup", "error"),
  success: stableClass("CheckboxGroup", "success"),
};
CheckboxGroup.extend = extend<CheckboxGroupProps>;
CheckboxGroup.withProps = withProps(CheckboxGroup);
