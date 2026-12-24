import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import { getGradient } from "#/src/color-functions.ts";
import type { OsechiGradient } from "#/src/colors.ts";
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
import type { VariableProp } from "#/src/style-props.ts";
import { textVariables } from "#/src/Text.variables.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const gradient = '[data-variant="gradient"]';
const cutAtTheStart = '[data-truncate="start"]';
const link = "[data-underline]";
const linkAlways = '[data-underline="always"]:not([data-variant="gradient"])';
const linkOnHover = '[data-underline="hover"]:not([data-variant="gradient"])';
const linkOffHover = '[data-underline="not-hover"]:not([data-variant="gradient"])';
const mouse = "@media (hover: hover)";
const touch = "@media (hover: none)";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    appearance: { default: null, [link]: "none" },
    backgroundClip: { default: null, [gradient]: "text" },
    backgroundColor: { default: null, [link]: "transparent" },
    backgroundImage: { default: null, [gradient]: "var(--text-gradient)" },
    borderRadius: { default: null, [link]: tokens["--osechi-radius-xl"] },
    borderStyle: { default: null, [link]: "none" },
    boxSizing: "border-box",
    color: { default: null, [link]: tokens["--osechi-color-text"] },
    cursor: { default: null, [link]: "pointer" },
    direction: {
      default: null,
      [cutAtTheStart]: { default: "rtl", ":dir(rtl)": "ltr" },
    },
    display: {
      default: null,
      "[data-line-clamp]": "-webkit-box",
      "[data-underline]:not([data-line-clamp])": "inline",
    },
    fontFamily: { default: tokens["--osechi-font-family"], "[data-inherit]": "inherit" },
    fontSize: {
      default: `var(--text-fz, ${tokens["--osechi-font-size-md"]})`,
      "[data-inherit]": "inherit",
    },
    fontWeight: {
      default: 400,
      "[data-inherit]": "inherit",
      "[data-underline]:not([data-inherit])": 500,
    },
    lineHeight: {
      default: `var(--text-lh, ${tokens["--osechi-line-height-md"]})`,
      "[data-inherit]:not([data-inline])": "inherit",
      "[data-inline]": 1,
    },
    margin: 0,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    overflow: { default: null, "[data-truncate]": "hidden", "[data-line-clamp]": "hidden" },
    padding: 0,
    textAlign: {
      default: null,
      [cutAtTheStart]: { default: "end", ":dir(rtl)": "start" },
    },
    textDecorationColor: { default: null, [link]: tokens["--osechi-color-muted"] },
    textDecorationLine: {
      default: "none",
      [linkAlways]: "underline",
      [linkOnHover]: {
        default: null,
        ":hover": { default: null, [mouse]: "underline" },
        ":active": { default: null, [touch]: "underline" },
      },
      [linkOffHover]: {
        default: "underline",
        ":hover": { default: null, [mouse]: "none" },
        ":active": { default: null, [touch]: "none" },
      },
    },
    textDecorationThickness: { default: null, [link]: "1.5px" },
    textOverflow: { default: null, "[data-truncate]": "ellipsis", "[data-line-clamp]": "ellipsis" },
    textUnderlineOffset: { default: null, [link]: "0.25rem" },
    textWrap: "var(--text-text-wrap, wrap)",
    WebkitBoxOrient: { default: null, "[data-line-clamp]": "vertical" },
    WebkitLineClamp: { default: null, "[data-line-clamp]": "var(--text-line-clamp)" },
    WebkitTextFillColor: { default: null, [gradient]: "transparent" },
    whiteSpace: { default: null, "[data-truncate]": "nowrap" },
  },
});

export type TextProps<T extends ValidComponent = "p"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** The font size and its line height: a key of both scales, a number of pixels or a CSS length. */
    size?: VariableProp<typeof textVariables, "text-fz">;
    /** The number of lines after which the text ends with an ellipsis. */
    lineClamp?: number;
    /** Cuts the text to one line, with an ellipsis at its end, or at its start for `"start"`. */
    truncate?: "end" | "start" | boolean;
    /** Sets `line-height` to 1, over the one of `size`. */
    inline?: boolean;
    /** Takes the font family, size, weight and line height of the parent, over `size`; the line height stays 1 with `inline`. */
    inherit?: boolean;
    variant?: "text" | "gradient";
    /** The colours and angle of the `gradient` variant, over the theme's `defaultGradient`. */
    gradient?: OsechiGradient;
    /** Renders a `span` when no `component` is given. */
    span?: boolean;
    textWrap?: "wrap" | "nowrap" | "balance" | "pretty" | "stable";
  }
>;

const defaults = defaultsOf<TextProps>(textVariables)({});

export function Text<T extends ValidComponent = "p">(props: TextProps<T>): JSX.Element;
export function Text(props: TextProps): JSX.Element;
export function Text<T extends ValidComponent = "p">(rawProps: TextProps<T>) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const { root } = createParts(textVariables, styles, props, {
    keep: ["gradient", "inherit", "inline", "lineClamp", "span", "truncate", "variant"],
    variables: {
      "text-fz": "size",
      "text-lh": () => props.size,
      "text-gradient": () =>
        props.variant === "gradient" ? getGradient(props.gradient, theme()) : undefined,
      "text-line-clamp": () => props.lineClamp,
      "text-text-wrap": "textWrap",
    },
    mod: () => [
      sizeMod(props.size),
      {
        variant: props.variant,
        truncate: props.truncate === true ? "end" : props.truncate,
        "line-clamp": typeof props.lineClamp === "number",
        inline: props.inline,
        inherit: props.inherit,
      },
    ],
  });
  const Root = dynamic(() => props.renderRoot ?? props.component ?? (props.span ? "span" : "p"));
  return <Root {...root} />;
}

Text.classes = { root: stableClass("Text", "root") };
Text.extend = extend<TextProps>;
const generic: <T extends ValidComponent = "p">(props: TextProps<T>) => JSX.Element = Text;
Text.withProps = withProps(generic);
