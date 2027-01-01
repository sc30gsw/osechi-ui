import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import type { ColorOption, ColorProps } from "#/src/colors.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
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
import { themeIconVariables } from "#/src/ThemeIcon.variables.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantBorder } from "#/src/variant-border.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--ti-bd": variantBorder.plain,
    "--ti-bg": {
      default: variantColors.background,
      '[data-variant="default"]': tokens["--osechi-color-default"],
    },
    "--ti-color": variantColors.color,
    "--ti-size": "1.75rem",
    alignItems: "center",
    backgroundColor: "var(--ti-bg)",
    backgroundImage: variantColors.image,
    "border-block": "var(--ti-bd)",
    "border-inline": "var(--ti-bd)",
    borderRadius: `var(--ti-radius, var(${defaultRadius.property}, calc(var(--ti-size) * 2 / 7)))`,
    boxSizing: "border-box",
    color: "var(--ti-color)",
    display: "inline-flex",
    height: "var(--ti-size)",
    justifyContent: "center",
    lineHeight: 1,
    minHeight: "var(--ti-size)",
    minWidth: "var(--ti-size)",
    position: "relative",
    userSelect: "none",
    width: "var(--ti-size)",
  },
});

const variantsOfThemeIcon = [
  "default",
  "filled",
  "light",
  "outline",
  "transparent",
  "white",
  "gradient",
] as const;

const sizes = {
  xs: 18,
  sm: 22,
  md: 28,
  lg: 34,
  xl: 44,
} as const;

type NamedSize = keyof typeof sizes;
type ThemeIconSize = NamedSize | number | (string & {});

const isNamedSize = (size: ThemeIconSize): size is NamedSize => Object.hasOwn(sizes, size);

const lengthOf = (size: ThemeIconSize | null | undefined) =>
  size !== null && size !== undefined && isNamedSize(size) ? sizes[size] : size;

export type ThemeIconProps = ElementProps<
  "div",
  typeof styles,
  ColorProps<(typeof variantsOfThemeIcon)[number]> & {
    /** The width and the height: `xs` to `xl`, `md` when unset, a number of pixels or any CSS length. The icon in it keeps its own size. */
    size?: VariableProp<typeof themeIconVariables, "ti-size", ThemeIconSize>;
    /** The corners: a key of the `radius` scale, a number of pixels or any CSS length. The theme's `defaultRadius` unless given, and two sevenths of the size when the theme has none. */
    radius?: VariableProp<typeof themeIconVariables, "ti-radius">;
    /** The icon. It takes the text colour through `currentColor`. When it tells something that no text beside it does, give the root `role="img"` and `aria-label`. */
    children?: JSX.Element;
  }
>;

const defaultVariant = "filled";
const defaults = defaultsOf<ThemeIconProps>(themeIconVariables)({ variant: defaultVariant });

const rootVariables = rootVariablesOf(themeIconVariables, defaults, {
  variables: { "ti-radius": "radius", "ti-size": (props) => lengthOf(props.size) },
  color: {
    variants: variantsOfThemeIcon,
    default: defaultVariant,
    paints: {
      "--ti-bg": (variant) => (variant === "default" ? "--osechi-color-default" : "background"),
      "--ti-color": "color",
      "--ti-bd": "line",
    },
  } satisfies ColorOption,
});

export function ThemeIcon(rawProps: ThemeIconProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(themeIconVariables, styles, props, {
    keep: ["size", "children"],
    ...rootVariables,
    mod: () => sizeMod(props.size),
  });
  return <div {...root}>{props.children}</div>;
}

ThemeIcon.classes = { root: stableClass("ThemeIcon", "root") };
ThemeIcon.varsResolver = varsResolverOf(themeIconVariables, defaults, rootVariables);
ThemeIcon.extend = extend<ThemeIconProps>;
ThemeIcon.withProps = withProps(ThemeIcon);
