import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import { headingOf, type HeadingOrder, isHeading } from "#/src/headings.ts";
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
import type { TextWrap } from "#/src/text-wrap.ts";
import { TitleRoot } from "#/src/title-root.tsx";
import { titleVariables } from "#/src/Title.variables.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    display: { default: null, "[data-line-clamp]": "-webkit-box" },
    fontFamily: tokens["--osechi-font-family-headings"],
    fontSize: "var(--title-fz)",
    fontWeight: "var(--title-fw)",
    letterSpacing: "-0.025em",
    lineHeight: "var(--title-lh)",
    margin: 0,
    overflow: { default: null, "[data-line-clamp]": "hidden" },
    textOverflow: { default: null, "[data-line-clamp]": "ellipsis" },
    textWrap: `var(--title-text-wrap, ${tokens["--osechi-text-wrap-headings"]})`,
    WebkitBoxOrient: { default: null, "[data-line-clamp]": "vertical" },
    WebkitLineClamp: { default: null, "[data-line-clamp]": "var(--title-line-clamp)" },
  },
});

export type TitleProps = ElementProps<
  "h1",
  typeof styles,
  {
    /** The heading's level, `h1` to `h6`. It also gives the font size, line height and weight where `size` does not. */
    order?: HeadingOrder;
    /** `h1` to `h6` takes the font size, line height and weight of that heading. A key of the font-size scale, a number of pixels or a CSS length sets the font size alone. */
    size?: VariableProp<typeof titleVariables, "title-fz">;
    /** The number of lines after which the heading ends with an ellipsis. */
    lineClamp?: number;
    /** `text-wrap` of the heading, over the theme's `headings.textWrap`. */
    textWrap?: TextWrap;
  }
>;

const headingIn = ({
  size,
  order,
}: {
  readonly size?: TitleProps["size"];
  readonly order: HeadingOrder;
}) => (isHeading(size) ? size : headingOf(order));

const defaults = defaultsOf<TitleProps>(titleVariables)({ order: 1 });

const rootVariables = rootVariablesOf(titleVariables, defaults, {
  variables: {
    "title-fw": (given) =>
      `var(--osechi-font-weight-${headingIn(given)}, ${tokens["--osechi-font-weight-headings"]})`,
    "title-lh": headingIn,
    "title-fz": ({ size, order }) => size ?? headingOf(order),
    "title-line-clamp": ({ lineClamp }) => lineClamp,
    "title-text-wrap": "textWrap",
  },
});

export function Title(rawProps: TitleProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(titleVariables, styles, props, {
    keep: ["lineClamp", "order", "size"],
    ...rootVariables,
    mod: () => [
      sizeMod(props.size),
      { order: props.order, "line-clamp": typeof props.lineClamp === "number" },
    ],
  });
  return <TitleRoot order={props.order} root={root} />;
}

Title.classes = { root: stableClass("Title", "root") };
Title.varsResolver = varsResolverOf(titleVariables, defaults, rootVariables);
Title.extend = extend<TitleProps>;
Title.withProps = withProps(Title);
