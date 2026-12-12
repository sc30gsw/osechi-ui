import * as stylex from "@stylexjs/stylex";
import { children, createUniqueId } from "solid-js";
import { Input } from "#/src/Input.tsx";
import {
  forwardedFieldProps,
  inputFieldDefaults,
  inputFieldKeys,
  type InputFieldProps,
  inputWrapperDefaults,
  inputWrapperKeys,
  type InputWrapperOwnProps,
  wrapperProps,
} from "#/src/input-field-props.ts";
import { given, inputLook } from "#/src/input-states.ts";
import { InputWrapperContent } from "#/src/input-wrapper-content.tsx";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import {
  type CarriedStyling,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";

const styles = stylex.create({
  root: {
    display: "grid",
    lineHeight: 1.55,
    rowGap: "0.25rem",
  },
});

export type TextInputProps = ElementProps<
  "input",
  typeof styles,
  InputFieldProps & InputWrapperOwnProps,
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<TextInputProps>("TextInput")({
  ...inputFieldDefaults,
  ...inputWrapperDefaults,
});

export function TextInput(rawProps: TextInputProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const generatedId = createUniqueId();
  const label = children(() => props.label);
  const description = children(() => props.description);
  const error = children(() => props.error);
  const success = children(() => props.success);
  const look = () =>
    inputLook({
      error: given(error()),
      success: given(success()),
      withErrorStyles: props.withErrorStyles,
      withSuccessStyles: props.withSuccessStyles,
    });
  const { root, part } = createParts("TextInput", styles, props, {
    forwards: "input",
    own: { type: "text" },
    keep: [...inputFieldKeys, ...inputWrapperKeys, "children"],
    mod: () => ({
      variant: props.variant,
      size: props.size,
      error: look() === "error",
      success: look() === "success",
    }),
  });
  const carry = <OwnPart extends string, OuterPart extends string>(
    parts: CarriedStyling<OwnPart, OuterPart>["parts"],
  ): CarriedStyling<OwnPart, OuterPart> => ({
    component: "TextInput",
    from: props,
    parts,
    theme,
    passesUnstyled: true,
  });
  return (
    <div {...root} ref={(element) => props.rootRef?.(element)}>
      <InputWrapperContent
        carriers={{ messages: carry, field: carry }}
        wrapper={wrapperProps(props)}
        inputId={typeof props.id === "string" ? props.id : generatedId}
        label={label()}
        description={description()}
        error={error()}
        success={success()}
        withAria={props.withAria}
        size={props.size}
      >
        <Input
          {...part("input")}
          {...forwardedFieldProps(props)}
          error={given(error())}
          success={given(success())}
        />
      </InputWrapperContent>
    </div>
  );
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
