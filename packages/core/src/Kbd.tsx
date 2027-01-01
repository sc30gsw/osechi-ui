import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import { kbdVariables } from "#/src/Kbd.variables.ts";
import { isNamedSize } from "#/src/named-size.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--kbd-fz": {
      default: "0.75rem",
      '[data-size="xs"]': "0.625rem",
      '[data-size="md"]': "0.875rem",
      '[data-size="lg"]': "1rem",
      '[data-size="xl"]': "1.25rem",
    },
    backgroundImage: `linear-gradient(${tokens["--osechi-color-key-start"]}, ${tokens["--osechi-color-key-end"]})`,
    borderRadius: "0.25em",
    boxShadow: `0 0 0 0.0625rem ${tokens["--osechi-color-key-edge"]}, inset 0 0.0625rem 0 0 ${tokens["--osechi-color-key-shine"]}, inset 0 -0.125em 0 0 ${tokens["--osechi-color-key-lip"]}`,
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    display: "inline-block",
    fontFamily: tokens["--osechi-font-family-monospace"],
    fontSize: "var(--kbd-fz)",
    lineHeight: 1.5,
    paddingBlockEnd: "0.275em",
    paddingBlockStart: "calc(0.15em + 0.0625rem)",
    paddingInline: "0.3em",
    textAlign: "center",
    whiteSpace: "nowrap",
  },
});

export type KbdProps = ElementProps<
  "kbd",
  typeof styles,
  {
    /** Font size of the key, which its height, padding and corners follow, `sm` unless given: `xs` to `xl`, a number of pixels or any CSS length. */
    size?: VariableProp<
      typeof kbdVariables,
      "kbd-fz",
      "xs" | "sm" | "md" | "lg" | "xl" | number | (string & {})
    >;
  }
>;

const defaults = defaultsOf<KbdProps>(kbdVariables)({});

const rootVariables = rootVariablesOf(kbdVariables, defaults, {
  variables: { "kbd-fz": (props) => (isNamedSize(props.size) ? undefined : props.size) },
});

export function Kbd(rawProps: KbdProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(kbdVariables, styles, props, {
    keep: ["size"],
    ...rootVariables,
    mod: () => sizeMod(props.size),
  });
  return <kbd {...root} />;
}

Kbd.classes = { root: stableClass("Kbd", "root") };
Kbd.varsResolver = varsResolverOf(kbdVariables, defaults, rootVariables);
Kbd.extend = extend<KbdProps>;
Kbd.withProps = withProps(Kbd);
