import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    color: `color-mix(in oklab, ${tokens["--osechi-color-text"]} calc(var(--input-grey, 0%) / 8), ${tokens["--osechi-color-muted"]})`,
    fontFamily: tokens["--osechi-font-family"],
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

export type InputPlaceholderProps = ElementProps<
  "span",
  typeof styles,
  {
    error?: boolean;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<InputPlaceholderProps>("InputPlaceholder")({ error: false });

export function InputPlaceholder(rawProps: InputPlaceholderProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("InputPlaceholder", styles, props, {
    keep: ["children", "error"],
    mod: () => ({ error: props.error }),
  });
  return <span {...root}>{props.children}</span>;
}

InputPlaceholder.classes = { root: stableClass("InputPlaceholder", "root") };
InputPlaceholder.extend = extend<InputPlaceholderProps>;
InputPlaceholder.withProps = withProps(InputPlaceholder);
