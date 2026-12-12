import * as stylex from "@stylexjs/stylex";
import { CloseButton, type CloseButtonProps } from "#/src/CloseButton.tsx";
import { useInput } from "#/src/input-context.ts";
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
    pointerEvents: "all",
  },
});

export type InputClearButtonProps = ElementProps<
  "button",
  typeof styles,
  {
    size?: CloseButtonProps["size"];
    variant?: CloseButtonProps["variant"];
    disabled?: boolean;
  }
>;

const defaults = defaultsOf<InputClearButtonProps>("InputClearButton")({
  variant: "transparent",
});

export function InputClearButton(rawProps: InputClearButtonProps) {
  const props = withDefaults(defaults, rawProps);
  const input = useInput();
  const inputSize = () => {
    const size = input?.size();
    return typeof size === "string" ? size : undefined;
  };
  const { root } = createParts("InputClearButton", styles, props, {
    keep: ["disabled", "size", "variant"],
    wraps: [],
  });
  return (
    <CloseButton
      {...root}
      size={props.size ?? inputSize() ?? "sm"}
      variant={props.variant}
      disabled={props.disabled}
    />
  );
}

InputClearButton.classes = {
  root: stableClass("InputClearButton", "root"),
};
InputClearButton.extend = extend<InputClearButtonProps>;
InputClearButton.withProps = withProps(InputClearButton);
