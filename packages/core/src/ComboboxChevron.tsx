import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { comboboxLength, type ComboboxSize } from "#/src/combobox-sizes.ts";
import { comboboxChevronVariables } from "#/src/ComboboxChevron.variables.ts";
import type { OsechiColor } from "#/src/colors.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { given } from "#/src/renders-something.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--combobox-chevron-color": "initial",
    "--combobox-chevron-size": "1.125rem",
    height: "var(--combobox-chevron-size)",
    stroke: {
      default: `var(--combobox-chevron-color, ${tokens["--osechi-color-muted"]})`,
      "@media (forced-colors: active)": "currentColor",
      "[data-error]": {
        default: `var(--combobox-chevron-color, ${tokens["--osechi-color-error"]})`,
        "@media (forced-colors: active)": "currentColor",
      },
    },
    width: "var(--combobox-chevron-size)",
  },
});

export type ComboboxChevronProps = ElementProps<
  "svg",
  typeof styles,
  {
    /** The width and height: `xs` to `xl`, a number of pixels or any CSS length. */
    size?: ComboboxSize;
    /** The line's colour: a key of the theme's colours or any CSS colour. */
    color?: OsechiColor;
    /** Draws it in the colour of an error, unless `color` is given. */
    error?: JSX.Element;
    children?: never;
  }
>;

const defaults = defaultsOf<ComboboxChevronProps>(comboboxChevronVariables)({});

const rootVariables = rootVariablesOf(comboboxChevronVariables, defaults, {
  variables: {
    "combobox-chevron-color": ({ color }) => color,
    "combobox-chevron-size": ({ size }) => comboboxLength(size, "chevron"),
  },
});

export function ComboboxChevron(rawProps: ComboboxChevronProps) {
  const props = withDefaults(defaults, rawProps);
  const error = children(() => props.error);
  const { root } = createParts(comboboxChevronVariables, styles, props, {
    keep: ["children", "color", "error", "size"],
    ...rootVariables,
    fallback: { "aria-hidden": () => "true" },
    mod: () => ["combobox-chevron", { error: given(error()) }, sizeMod(props.size)],
  });
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      {...root}
    >
      <path d="M3.5 6 8 10.5 12.5 6" />
    </svg>
  );
}

ComboboxChevron.classes = { root: stableClass("ComboboxChevron", "root") };
ComboboxChevron.varsResolver = varsResolverOf(comboboxChevronVariables, defaults, rootVariables);
ComboboxChevron.extend = extend<ComboboxChevronProps>;
ComboboxChevron.withProps = withProps(ComboboxChevron);
