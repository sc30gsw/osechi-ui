import * as stylex from "@stylexjs/stylex";
import { InputBase } from "#/src/InputBase.tsx";
import type { InputBaseOwnProps } from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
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
  root: {},
});

export type TextInputProps = ElementProps<
  "input",
  typeof styles,
  InputBaseOwnProps,
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<TextInputProps>("TextInput")({
  labelElement: "label",
  loading: false,
  loadingPosition: "right",
  multiline: false,
  pointer: false,
  required: false,
  size: "sm",
  variant: "default",
  withAria: true,
  withErrorStyles: true,
  withSuccessStyles: true,
});

export function TextInput(rawProps: TextInputProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("TextInput", styles, props, {
    own: { type: "text" },
    wraps: [
      "label",
      "required",
      "description",
      "wrapper",
      "input",
      "section",
      "bottomSection",
      "error",
      "success",
    ],
  });
  return <InputBase {...root} size={props.size} variant={props.variant} />;
}

TextInput.classes = {
  root: stableClass("TextInput", "root"),
  label: stableClass("TextInput", "label"),
  required: stableClass("TextInput", "required"),
  description: stableClass("TextInput", "description"),
  wrapper: stableClass("TextInput", "wrapper"),
  input: stableClass("TextInput", "input"),
  section: stableClass("TextInput", "section"),
  bottomSection: stableClass("TextInput", "bottomSection"),
  error: stableClass("TextInput", "error"),
  success: stableClass("TextInput", "success"),
};
TextInput.extend = extend<TextInputProps>;
TextInput.withProps = withProps(TextInput);
