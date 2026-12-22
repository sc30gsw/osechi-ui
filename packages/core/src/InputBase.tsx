import * as stylex from "@stylexjs/stylex";
import type { JSX, ValidComponent } from "@solidjs/web";
import { children, createUniqueId } from "solid-js";
import { Input } from "#/src/Input.tsx";
import {
  forwardedFieldProps,
  inputFieldDefaults,
  inputFieldKeys,
  type InputBaseOwnProps,
  type InputControlChildren,
  inputWrapperDefaults,
  inputWrapperKeys,
  wrapperProps,
} from "#/src/input-field-props.ts";
import { given, inputLook } from "#/src/input-states.ts";
import { InputWrapperContent } from "#/src/input-wrapper-content.tsx";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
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

export type InputBaseProps<T extends ValidComponent = "input"> = PolymorphicProps<
  T,
  typeof styles,
  InputBaseOwnProps & InputControlChildren<T>,
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<InputBaseProps>("InputBase")({
  ...inputFieldDefaults,
  ...inputWrapperDefaults,
  component: "input",
});

export function InputBase<T extends ValidComponent = "input">(
  props: InputBaseProps<T>,
): JSX.Element;
export function InputBase(props: InputBaseProps): JSX.Element;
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
  const carried = carrierOf("InputBase", props, theme, { passesUnstyled: true });
  return (
    <div {...root} ref={(element) => props.rootRef?.(element)}>
      <InputWrapperContent
        carriers={{ messages: carried, field: carried }}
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
          component={props.component}
          renderRoot={props.renderRoot}
          error={given(error())}
          success={given(success())}
        >
          {props.children}
        </Input>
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
const generic: <T extends ValidComponent = "input">(props: InputBaseProps<T>) => JSX.Element =
  InputBase;
InputBase.withProps = withProps(generic);
