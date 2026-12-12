import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createUniqueId } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { given } from "#/src/input-states.ts";
import { InputWrapperContent, type InputWrapperOrderItem } from "#/src/input-wrapper-content.tsx";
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
import type { ScaleValue } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";

const styles = stylex.create({
  root: {
    display: "grid",
    lineHeight: 1.55,
    rowGap: "0.25rem",
  },
});

export type InputWrapperProps = ElementProps<
  "div",
  typeof styles,
  {
    label?: JSX.Element;
    description?: JSX.Element;
    error?: JSX.Element;
    success?: JSX.Element;
    required?: boolean;
    withAsterisk?: boolean;
    inputContainer?: (children: JSX.Element) => JSX.Element;
    inputWrapperOrder?: readonly InputWrapperOrderItem[];
    labelElement?: "label" | "div";
    size?: ScaleValue<"font-size">;
    children?: JSX.Element;
  },
  InputWrapperPart
>;

const defaults = defaultsOf<InputWrapperProps>("InputWrapper")({
  labelElement: "label",
  required: false,
});

export function InputWrapper(rawProps: InputWrapperProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const inputId = createUniqueId();
  const label = children(() => props.label);
  const description = children(() => props.description);
  const error = children(() => props.error);
  const success = children(() => props.success);
  const { root } = createParts("InputWrapper", styles, props, {
    keep: [
      "children",
      "description",
      "error",
      "inputContainer",
      "inputWrapperOrder",
      "label",
      "labelElement",
      "required",
      "size",
      "success",
      "withAsterisk",
    ],
    mod: () => [
      sizeMod(props.size),
      { success: given(success()) && !given(error()), error: given(error()) },
    ],
  });
  return (
    <div {...root}>
      <InputWrapperContent
        carriers={{
          messages: (parts) => ({ component: "InputWrapper", from: props, parts, theme }),
          field: () => undefined,
        }}
        inputId={inputId}
        label={label()}
        description={description()}
        error={error()}
        success={success()}
        required={props.required}
        withAsterisk={props.withAsterisk}
        withAria
        labelElement={props.labelElement}
        inputWrapperOrder={props.inputWrapperOrder}
        inputContainer={props.inputContainer}
        size={props.size}
      >
        {props.children}
      </InputWrapperContent>
    </div>
  );
}

InputWrapper.classes = {
  root: stableClass("InputWrapper", "root"),
  label: stableClass("InputWrapper", "label"),
  required: stableClass("InputWrapper", "required"),
  description: stableClass("InputWrapper", "description"),
  error: stableClass("InputWrapper", "error"),
  success: stableClass("InputWrapper", "success"),
};
InputWrapper.extend = extend<InputWrapperProps>;
InputWrapper.withProps = withProps(InputWrapper);
