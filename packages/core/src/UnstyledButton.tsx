import * as stylex from "@stylexjs/stylex";
import { createMemo } from "solid-js";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { pressedByAgent } from "#/src/pressed-by-agent.ts";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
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

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: "transparent",
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: "inherit",
    cursor: tokens["--osechi-cursor-type"],
    font: "inherit",
    fontSize: tokens["--osechi-font-size-md"],
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    padding: 0,
    textAlign: "start",
    textDecoration: "none",
    touchAction: "manipulation",
  },
});

export type UnstyledButtonProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles
>;

const defaults = defaultsOf<UnstyledButtonProps>("UnstyledButton")({ component: "button" });

export function UnstyledButton<T extends ValidComponent = "button">(
  props: UnstyledButtonProps<T>,
): JSX.Element;
export function UnstyledButton(props: UnstyledButtonProps): JSX.Element;
export function UnstyledButton<T extends ValidComponent = "button">(
  rawProps: UnstyledButtonProps<T>,
) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("UnstyledButton", styles, props);
  const Root = dynamic(() => props.renderRoot ?? props.component);
  const type = createMemo(
    () => buttonAttributes(props, "type" in root ? root.type : undefined).type,
  );
  const own = createMemo(() => {
    const given = type();
    return given === undefined ? {} : { type: given };
  });
  const pressed = pressedByAgent(root);
  return <Root {...root} {...pressed} {...own()} />;
}

UnstyledButton.classes = { root: stableClass("UnstyledButton", "root") };
UnstyledButton.extend = extend<UnstyledButtonProps>;
const generic: <T extends ValidComponent = "button">(props: UnstyledButtonProps<T>) => JSX.Element =
  UnstyledButton;
UnstyledButton.withProps = withProps(generic);
