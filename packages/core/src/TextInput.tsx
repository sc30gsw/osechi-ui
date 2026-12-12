import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createUniqueId } from "solid-js";
import { Input } from "#/src/Input.tsx";
import type { InputFieldProps } from "#/src/input-field-props.ts";
import { given, inputLook } from "#/src/input-states.ts";
import { InputWrapperContent, type InputWrapperOrderItem } from "#/src/input-wrapper-content.tsx";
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
  InputFieldProps & {
    label?: JSX.Element;
    description?: JSX.Element;
    error?: JSX.Element;
    success?: JSX.Element;
    withAsterisk?: boolean;
    inputContainer?: (children: JSX.Element) => JSX.Element;
    inputWrapperOrder?: readonly InputWrapperOrderItem[];
    labelElement?: "label" | "div";
  },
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
    keep: [
      "bottomSection",
      "children",
      "description",
      "disabled",
      "error",
      "inputContainer",
      "inputSize",
      "inputWrapperOrder",
      "label",
      "labelElement",
      "leftSection",
      "leftSectionPointerEvents",
      "leftSectionWidth",
      "loaderProps",
      "loading",
      "loadingPosition",
      "multiline",
      "pointer",
      "radius",
      "required",
      "rightSection",
      "rightSectionPointerEvents",
      "rightSectionWidth",
      "rootRef",
      "size",
      "success",
      "variant",
      "withAria",
      "withAsterisk",
      "withErrorStyles",
      "withSuccessStyles",
    ],
    mod: () => ({
      variant: props.variant,
      size: props.size,
      error: look() === "error",
      success: look() === "success",
    }),
  });
  const carry = <OwnPart extends string, OuterPart extends string>(
    parts: CarriedStyling<OwnPart, OuterPart>["parts"],
  ): CarriedStyling<OwnPart, OuterPart> => ({ component: "TextInput", from: props, parts, theme });
  return (
    <div {...root} ref={(element) => props.rootRef?.(element)}>
      <InputWrapperContent
        carriers={{ messages: carry, field: carry }}
        inputId={typeof props.id === "string" ? props.id : generatedId}
        label={label()}
        description={description()}
        error={error()}
        success={success()}
        required={props.required}
        withAsterisk={props.withAsterisk}
        withAria={props.withAria}
        labelElement={props.labelElement}
        inputWrapperOrder={props.inputWrapperOrder}
        inputContainer={props.inputContainer}
        size={props.size}
      >
        <Input
          {...part("input")}
          error={given(error())}
          success={given(success())}
          required={props.required}
          variant={props.variant}
          size={props.size}
          radius={props.radius}
          leftSection={props.leftSection}
          leftSectionWidth={props.leftSectionWidth}
          leftSectionPointerEvents={props.leftSectionPointerEvents}
          rightSection={props.rightSection}
          rightSectionWidth={props.rightSectionWidth}
          rightSectionPointerEvents={props.rightSectionPointerEvents}
          bottomSection={props.bottomSection}
          disabled={props.disabled}
          pointer={props.pointer}
          withErrorStyles={props.withErrorStyles}
          withSuccessStyles={props.withSuccessStyles}
          multiline={props.multiline}
          inputSize={props.inputSize}
          loading={props.loading}
          loadingPosition={props.loadingPosition}
          loaderProps={props.loaderProps}
          withAria={props.withAria}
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
