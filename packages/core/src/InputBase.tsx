import * as stylex from "@stylexjs/stylex";
import { children, createUniqueId } from "solid-js";
import { Input } from "#/src/Input.tsx";
import type { InputBaseOwnProps } from "#/src/input-field-props.ts";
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
    control: "input",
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
  ): CarriedStyling<OwnPart, OuterPart> => ({ component: "InputBase", from: props, parts, theme });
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
