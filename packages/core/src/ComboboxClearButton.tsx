import * as stylex from "@stylexjs/stylex";
import type { JSX, ValidComponent } from "@solidjs/web";
import { callHandler } from "#/src/call-handler.ts";
import { InputClearButton, type InputClearButtonProps } from "#/src/InputClearButton.tsx";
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

export type ComboboxClearButtonProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** Called when the button is pressed, before `onClick`. */
    onClear: () => void;
    size?: InputClearButtonProps["size"];
    variant?: InputClearButtonProps["variant"];
    disabled?: boolean;
  }
>;

const defaults = defaultsOf<ComboboxClearButtonProps>("ComboboxClearButton")({});

export function ComboboxClearButton<T extends ValidComponent = "button">(
  props: ComboboxClearButtonProps<T>,
): JSX.Element;
export function ComboboxClearButton(props: ComboboxClearButtonProps): JSX.Element;
export function ComboboxClearButton(rawProps: ComboboxClearButtonProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("ComboboxClearButton", styles, props, {
    keep: ["disabled", "onClear", "size", "variant"],
    own: { tabindex: -1 },
    fallback: { "aria-hidden": () => "true" },
    wraps: [],
  });
  return (
    <InputClearButton
      {...root}
      component={props.component}
      renderRoot={props.renderRoot}
      size={props.size}
      variant={props.variant}
      disabled={props.disabled}
      onMouseDown={(event: MouseEvent) => {
        event.preventDefault();
        callHandler(props.onMouseDown, event);
      }}
      onClick={(event: MouseEvent) => {
        props.onClear();
        callHandler(props.onClick, event);
      }}
    />
  );
}

ComboboxClearButton.classes = { root: stableClass("ComboboxClearButton", "root") };
ComboboxClearButton.extend = extend<ComboboxClearButtonProps>;
const generic: <T extends ValidComponent = "button">(
  props: ComboboxClearButtonProps<T>,
) => JSX.Element = ComboboxClearButton;
ComboboxClearButton.withProps = withProps(generic);
