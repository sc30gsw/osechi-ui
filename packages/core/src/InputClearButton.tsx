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
import { tokens } from "#/src/tokens.stylex.ts";

const ownLook = '[data-default-look][data-variant="transparent"]';

const styles = stylex.create({
  root: {
    backgroundColor: {
      [ownLook]: "transparent",
      [`${ownLook}:hover:not(:disabled, [data-disabled])`]: {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default-hover"],
      },
      [`${ownLook}:active:not(:disabled, [data-disabled])`]: tokens["--osechi-color-default-hover"],
    },
    color: {
      [ownLook]: tokens["--osechi-color-muted"],
      [`${ownLook}:has(> :nth-child(2))`]: tokens["--osechi-color-text"],
    },
  },
});

export type InputClearButtonProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  {
    size?: CloseButtonProps["size"];
    /** Another look. Without one, a muted cross takes a grey circle under the pointer and while pressed. */
    variant?: CloseButtonProps["variant"];
    disabled?: boolean;
  }
>;

const underItsOwnLook: Pick<CloseButtonProps, "variant"> = { variant: "transparent" };

const defaults = defaultsOf<InputClearButtonProps>("InputClearButton")({});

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
    mod: () => ({ "default-look": props.variant === undefined }),
    wraps: [],
  });
  return (
    <CloseButton
      {...root}
      component={props.component}
      renderRoot={props.renderRoot}
      size={props.size ?? input?.size() ?? "sm"}
      variant={props.variant ?? underItsOwnLook.variant}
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
