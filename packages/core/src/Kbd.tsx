import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import { kbdVariables } from "#/src/Kbd.variables.ts";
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

const styles = stylex.create({
  root: {
    "--kbd-fz": tokens["--osechi-font-size-sm"],
    alignItems: "center",
    backgroundColor: tokens["--osechi-color-default"],
    borderRadius: tokens["--osechi-radius-lg"],
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    columnGap: "calc(0.125em / 0.875)",
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--kbd-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    height: "calc(1.5em / 0.875)",
    justifyContent: "center",
    lineHeight: "calc(1.25 / 0.875)",
    paddingInline: "calc(0.5em / 0.875)",
    textAlign: "center",
    whiteSpace: "nowrap",
  },
});

export type KbdProps = ElementProps<
  "kbd",
  typeof styles,
  {
    /** Font size of the key, which its height and padding follow: a key of the `font-size` scale (`xs` to `xl`), a number of pixels or any CSS length. */
    size?: VariableProp<typeof kbdVariables, "kbd-fz">;
  }
>;

const defaults = defaultsOf<KbdProps>(kbdVariables)({});

export function Kbd(rawProps: KbdProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(kbdVariables, styles, props, {
    variables: { "kbd-fz": "size" },
    mod: () => sizeMod(props.size),
  });
  return <kbd {...root} />;
}

Kbd.classes = { root: stableClass("Kbd", "root") };
Kbd.extend = extend<KbdProps>;
Kbd.withProps = withProps(Kbd);
