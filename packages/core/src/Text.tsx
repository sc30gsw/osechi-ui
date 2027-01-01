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
import type { TextWrap } from "#/src/text-wrap.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const gradient = '[data-variant="gradient"]';
const cutAtTheStart = '[data-truncate="start"]';
const onRightToLeft = `:where(${writingDirection.rightToLeft})`;

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    backgroundClip: { default: null, [gradient]: "text" },
    backgroundImage: { default: null, [gradient]: "var(--text-gradient)" },
    boxSizing: "border-box",
    color: "inherit",
    direction: {
      default: null,
      [cutAtTheStart]: { default: "rtl", [onRightToLeft]: "ltr" },
    },
    display: { default: null, "[data-line-clamp]": "-webkit-box" },
    fontFamily: { default: tokens["--osechi-font-family"], "[data-inherit]": "inherit" },
    fontSize: {
      default: `var(--text-fz, ${tokens["--osechi-font-size-md"]})`,
      "[data-inherit]": "inherit",
    },
    fontWeight: { default: tokens["--osechi-font-weight-regular"], "[data-inherit]": "inherit" },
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
      [cutAtTheStart]: { default: "end", [onRightToLeft]: "start" },
    },
    textDecorationLine: "none",
    textOverflow: { default: null, "[data-truncate]": "ellipsis", "[data-line-clamp]": "ellipsis" },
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
    textWrap?: TextWrap;
  }
>;

const defaults = defaultsOf<TextProps>(textVariables)({});

const rootVariables = rootVariablesOf(textVariables, defaults, {
  variables: {
    "text-fz": "size",
    "text-lh": (props) => props.size,
    "text-gradient": (props, theme) =>
      props.variant === "gradient" ? getGradient(props.gradient, theme) : undefined,
    "text-line-clamp": (props) => props.lineClamp,
    "text-text-wrap": "textWrap",
  },
});

export function Text<T extends ValidComponent = "p">(props: TextProps<T>): JSX.Element;
export function Text(props: TextProps): JSX.Element;
export function Text<T extends ValidComponent = "p">(rawProps: TextProps<T>) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(textVariables, styles, props, {
    keep: ["gradient", "inherit", "inline", "lineClamp", "span", "truncate", "variant"],
    ...rootVariables,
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
Text.varsResolver = varsResolverOf(textVariables, defaults, rootVariables);
Text.extend = extend<TextProps>;
const generic: <T extends ValidComponent = "p">(props: TextProps<T>) => JSX.Element = Text;
Text.withProps = withProps(generic);
