import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { useActionBar } from "#/src/action-bar-context.ts";
import { callHandler } from "#/src/call-handler.ts";
import { CloseButton, type CloseButtonProps } from "#/src/CloseButton.tsx";
import { isUnstyled } from "#/src/part-sources.ts";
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
    "::before": {
      content: { default: null, "@media (pointer: coarse)": '""' },
      inset: "calc((2.5rem - var(--cb-size)) / -2)",
      position: "absolute",
    },
  },
});

export type ActionBarCloseButtonProps = ElementProps<
  "button",
  typeof styles,
  {
    size?: CloseButtonProps["size"];
    variant?: CloseButtonProps["variant"];
    radius?: CloseButtonProps["radius"];
    iconSize?: CloseButtonProps["iconSize"];
    icon?: CloseButtonProps["icon"];
    disabled?: CloseButtonProps["disabled"];
    children?: CloseButtonProps["children"];
  }
>;

const defaults = defaultsOf<ActionBarCloseButtonProps>("ActionBarCloseButton")({});

export function ActionBarCloseButton(rawProps: ActionBarCloseButtonProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const bar = useActionBar("ActionBar.CloseButton");
  const carried = bar.carried({ root: "closeButton" });
  const { root } = createParts("ActionBarCloseButton", styles, props, {
    keep: ["children", "size", "variant"],
    own: { "aria-label": "Close" },
    carried,
    wraps: [],
  });
  return (
    <CloseButton
      {...root}
      size={props.size}
      variant={props.variant}
      unstyled={isUnstyled(props, carried)}
      onClick={(event) => {
        callHandler(props.onClick, event);
        bar.close();
      }}
    >
      {props.children}
    </CloseButton>
  );
}

ActionBarCloseButton.classes = { root: stableClass("ActionBarCloseButton", "root") };
ActionBarCloseButton.extend = extend<ActionBarCloseButtonProps>;
ActionBarCloseButton.withProps = withProps(ActionBarCloseButton);
