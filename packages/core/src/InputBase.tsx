import * as stylex from "@stylexjs/stylex";
import { children, createUniqueId } from "solid-js";
import { Input } from "#/src/Input.tsx";
import {
  forwardedFieldProps,
  inputFieldDefaults,
  inputFieldKeys,
  type InputBaseOwnProps,
  inputWrapperDefaults,
  inputWrapperKeys,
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

export type InputBaseProps = ElementProps<
  "input",
  typeof styles,
  InputBaseOwnProps,
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<InputBaseProps>("InputBase")({
  ...inputFieldDefaults,
  ...inputWrapperDefaults,
});

export function InputBase(rawProps: InputBaseProps) {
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
  const { root, part } = createParts("InputBase", styles, props, {
    forwards: "input",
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
    component: "InputBase",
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

InputBase.classes = {
  root: stableClass("InputBase", "root"),
  label: stableClass("InputBase", "label"),
  required: stableClass("InputBase", "required"),
  description: stableClass("InputBase", "description"),
  wrapper: stableClass("InputBase", "wrapper"),
  input: stableClass("InputBase", "input"),
  section: stableClass("InputBase", "section"),
  bottomSection: stableClass("InputBase", "bottomSection"),
  error: stableClass("InputBase", "error"),
  success: stableClass("InputBase", "success"),
};
InputBase.extend = extend<InputBaseProps>;
InputBase.withProps = withProps(InputBase);
