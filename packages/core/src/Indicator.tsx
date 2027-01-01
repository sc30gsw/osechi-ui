import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { type IndicatorOffset, type IndicatorPosition, placeOf } from "#/src/indicator-place.ts";
import { indicatorVariables } from "#/src/Indicator.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const pulse = stylex.keyframes({
  from: { opacity: 0.6, transform: "scale(0)" },
  to: { opacity: 0, transform: "scale(2.8)" },
});

const styles = stylex.create({
  root: {
    "--indicator-bottom": "auto",
    "--indicator-color": "var(--osechic-shade-filled)",
    "--indicator-left": "auto",
    "--indicator-radius": "9999px",
    "--indicator-right": "auto",
    "--indicator-size": { default: "0.625rem", "[data-with-label]": "1.25rem" },
    "--indicator-text-color": "var(--osechic-shade-contrast)",
    "--indicator-top": "auto",
    "--indicator-z-index": "200",
    display: { default: "block", "[data-inline]": "inline-block" },
    position: "relative",
  },
  indicator: {
    alignItems: "center",
    backgroundColor: "var(--indicator-color)",
    borderColor: tokens["--osechi-color-body"],
    borderRadius: "var(--indicator-radius)",
    borderStyle: "solid",
    borderWidth: { default: 0, "[data-with-border]": "0.125rem" },
    bottom: "var(--indicator-bottom)",
    boxSizing: "border-box",
    color: "var(--indicator-text-color)",
    display: "flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-xs"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    height: "var(--indicator-size)",
    insetInlineEnd: "var(--indicator-right)",
    insetInlineStart: "var(--indicator-left)",
    justifyContent: "center",
    lineHeight: 1,
    minWidth: "var(--indicator-size)",
    paddingInline: {
      default: 0,
      "[data-with-label]": { default: "0.3125rem", "[data-with-border]": "0.1875rem" },
    },
    position: "absolute",
    top: "var(--indicator-top)",
    transform: {
      default: "translate(var(--indicator-translate-x), var(--indicator-translate-y))",
      [`:is(${writingDirection.rightToLeft})`]:
        "translate(calc(var(--indicator-translate-x) * -1), var(--indicator-translate-y))",
    },
    whiteSpace: "nowrap",
    zIndex: "var(--indicator-z-index)",
    "::before": {
      animationDuration: "1s",
      animationIterationCount: "infinite",
      animationName: {
        default: pulse,
        "@media (prefers-reduced-motion: reduce)": "none",
      },
      animationTimingFunction: "linear",
      backgroundColor: "var(--indicator-color)",
      borderRadius: "inherit",
      content: { default: null, "[data-processing]": '""' },
      inset: 0,
      position: "absolute",
      zIndex: -1,
    },
  },
});

export type IndicatorProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The place of the indicator over the children, `top-end` unless given. Its middle lies on that corner, edge or centre. In a page written right to left, `start` is the right side and `end` the left one. */
    position?: IndicatorPosition;
    /** Moves the indicator inwards from its corner or edge by a number of pixels, 0 unless given, for children with round corners. `{ x, y }` moves it by a different number along each axis. A negative number moves it outwards. */
    offset?: IndicatorOffset;
    /** Makes the root as wide as its children, for children with a width of their own. */
    inline?: boolean;
    /** The height of the indicator and its least width: a number of pixels or any CSS length. 10 pixels unless given, and 20 with a label. */
    size?: VariableProp<typeof indicatorVariables, "indicator-size">;
    /** What the indicator shows, such as a count. It is read with the children, before them. Without a label the indicator is a dot that assistive technology does not hear of. */
    label?: JSX.Element;
    /** The corners of the indicator: a key of the `radius` scale, a number of pixels or any CSS length. Fully round unless given. */
    radius?: VariableProp<typeof indicatorVariables, "indicator-radius">;
    /** The colour of the indicator: a palette, a palette's shade or any CSS colour, the primary palette unless given. */
    color?: OsechiColor;
    /** Draws a line of the page's colour around the indicator, which parts it from the children. */
    withBorder?: boolean;
    /** Renders the children with no indicator. */
    disabled?: boolean;
    /** Sends rings out from the indicator. It stands still for a user who asks for reduced motion. */
    processing?: boolean;
    /** `--indicator-z-index` on the root, 200 unless given. */
    zIndex?: VariableProp<typeof indicatorVariables, "indicator-z-index", number | string>;
    /** The theme's `autoContrast` unless given. On, the label is black or white, or the palette's own text, by which meets its contrast on `color`. `false` makes it the theme's white. */
    autoContrast?: boolean;
    /** The highest number that `label` shows. A higher one shows as this number and a plus sign, such as `99+`. A `label` that is not a number shows as it is. */
    maxValue?: number;
    /** `false` renders no indicator while `label` is 0 or `"0"`. */
    showZero?: boolean;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<IndicatorProps>(indicatorVariables)({
  position: "top-end",
  offset: 0,
  showZero: true,
});

const rootVariables = rootVariablesOf(indicatorVariables, defaults, {
  variables: {
    "indicator-size": "size",
    "indicator-radius": "radius",
    "indicator-z-index": "zIndex",
    "indicator-top": ({ position, offset }) => placeOf(position, offset).top,
    "indicator-bottom": ({ position, offset }) => placeOf(position, offset).bottom,
    "indicator-left": ({ position, offset }) => placeOf(position, offset).left,
    "indicator-right": ({ position, offset }) => placeOf(position, offset).right,
    "indicator-translate-x": ({ position, offset }) => placeOf(position, offset).translateX,
    "indicator-translate-y": ({ position, offset }) => placeOf(position, offset).translateY,
  },
  color: {
    filled: { color: "--indicator-color", text: "--indicator-text-color" },
    orPrimary: true,
  },
});

export function Indicator(rawProps: IndicatorProps) {
  const props = withDefaults(defaults, rawProps);
  const label = children(() => props.label);
  const withLabel = () => rendersSomething(label());
  const isShown = () => !props.disabled && (props.showZero || (label() !== 0 && label() !== "0"));
  const shownLabel = () => {
    const value = label();
    const highest = props.maxValue;
    return typeof value === "number" && highest !== undefined && value > highest
      ? `${highest}+`
      : value;
  };
  const { root, part } = createParts(indicatorVariables, styles, props, {
    keep: [
      "position",
      "offset",
      "inline",
      "size",
      "label",
      "color",
      "withBorder",
      "disabled",
      "processing",
      "autoContrast",
      "maxValue",
      "showZero",
      "children",
    ],
    ...rootVariables,
    mod: () => [
      sizeMod(props.size),
      { inline: Boolean(props.inline), "with-label": !props.disabled && withLabel() },
    ],
  });
  return (
    <div {...root}>
      <Show when={isShown()}>
        <div
          {...part("indicator")}
          data-with-label={withLabel() ? "" : undefined}
          data-with-border={props.withBorder ? "" : undefined}
          data-processing={props.processing ? "" : undefined}
        >
          {shownLabel()}
        </div>
      </Show>
      {props.children}
    </div>
  );
}

Indicator.classes = {
  root: stableClass("Indicator", "root"),
  indicator: stableClass("Indicator", "indicator"),
};
Indicator.varsResolver = varsResolverOf(indicatorVariables, defaults, rootVariables);
Indicator.extend = extend<IndicatorProps>;
Indicator.withProps = withProps(Indicator);
