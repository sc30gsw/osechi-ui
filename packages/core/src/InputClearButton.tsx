import * as stylex from "@stylexjs/stylex";
import type { JSX, ValidComponent } from "@solidjs/web";
import { CloseButton, type CloseButtonProps } from "#/src/CloseButton.tsx";
import { useInput } from "#/src/input-context.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
});

export type InputClearButtonProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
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

export function InputClearButton<T extends ValidComponent = "button">(
  props: InputClearButtonProps<T>,
): JSX.Element;
export function InputClearButton(props: InputClearButtonProps): JSX.Element;
export function InputClearButton(rawProps: InputClearButtonProps) {
  const props = withDefaults(defaults, rawProps);
  const input = useInput();
  const { root } = createParts("InputClearButton", styles, props, {
    keep: ["disabled", "size", "variant"],
    keptStyle: () => ({ "pointer-events": "all" }),
    wraps: [],
  });
  return (
    <CloseButton
      {...root}
      component={props.component}
      renderRoot={props.renderRoot}
      size={props.size ?? input?.size() ?? "sm"}
      variant={props.variant}
      disabled={props.disabled}
    />
  );
}

InputClearButton.classes = {
  root: stableClass("InputClearButton", "root"),
};
InputClearButton.extend = extend<InputClearButtonProps>;
const generic: <T extends ValidComponent = "button">(
  props: InputClearButtonProps<T>,
) => JSX.Element = InputClearButton;
InputClearButton.withProps = withProps(generic);
