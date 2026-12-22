import * as stylex from "@stylexjs/stylex";
import { children, createUniqueId } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { Input } from "#/src/Input.tsx";
import {
  forwardedFieldProps,
  inputFieldDefaults,
  inputFamily,
  inputFieldKeys,
  type InputBaseOwnProps,
  inputWrapperDefaults,
  inputWrapperKeys,
  wrapperProps,
} from "#/src/input-field-props.ts";
import { InputWrapperContent } from "#/src/input-wrapper-content.tsx";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { given } from "#/src/renders-something.ts";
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

const defaults = defaultsOf<InputBaseProps>(
  "InputBase",
  inputFamily,
)({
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
  const { root, part } = createParts("InputBase", styles, props, {
    forwards: "input",
    keep: [...inputFieldKeys, ...inputWrapperKeys, "children"],
    mod: () => [
      sizeMod(props.size),
      {
        variant: props.variant,
        error: given(error()),
        success: given(success()) && !given(error()),
      },
    ],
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
        variant={props.variant}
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
