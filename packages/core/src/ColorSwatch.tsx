import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { checkerboard } from "#/src/checkerboard.stylex.ts";
import { colorSwatchVariables } from "#/src/ColorSwatch.variables.ts";
import { isWritableValue } from "#/src/css-syntax.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { isLinkOrButton } from "#/src/is-link-or-button.ts";
import { pressable } from "#/src/pressable.stylex.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const shownColor = "--osechic-swatch-color";

const canPress = `:is(${pressable.elements}):not(${pressable.locked})`;
const hoveredNotPressed = `${canPress}:hover:not(:active)`;
const pressed = `${canPress}:active`;
const hoveredScale = 1.1;
const pressedScale = 0.97;
const edgeLeftByThePress = `calc(-50% * (${hoveredScale} / ${pressedScale} - 1))`;

const styles = stylex.create({
  root: {
    "--cs-radius": "9999px",
    "--cs-size": "1.75rem",
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: { default: null, [canPress]: "none" },
    appearance: "none",
    backgroundColor: "transparent",
    borderRadius: "var(--cs-radius)",
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: "inherit",
    cursor: { default: null, [canPress]: tokens["--osechi-cursor-type"] },
    display: "block",
    font: "inherit",
    height: "var(--cs-size)",
    lineHeight: 1,
    minHeight: "var(--cs-size)",
    minWidth: "var(--cs-size)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    padding: 0,
    position: "relative",
    textDecoration: "none",
    transform: {
      default: null,
      [hoveredNotPressed]: {
        default: null,
        "@media (hover: hover)": `scale(${hoveredScale})`,
      },
      [pressed]: `scale(${pressedScale})`,
    },
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "none",
      [canPress]: {
        default: "transform, background-color",
        "@media (prefers-reduced-motion: reduce)": "none",
      },
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: { default: null, [canPress]: "none" },
    width: "var(--cs-size)",
    "::after": {
      borderRadius: "inherit",
      content: { default: null, [pressed]: '""' },
      inset: edgeLeftByThePress,
      position: "absolute",
    },
  },
  alphaOverlay: {
    backgroundImage: {
      default: checkerboard.image,
      "@media (forced-colors: active)":
        "repeating-conic-gradient(color-mix(in srgb, Canvas 85%, CanvasText) 0% 25%, Canvas 0% 50%)",
    },
    backgroundPosition: checkerboard.position,
    backgroundSize: checkerboard.size,
    borderRadius: "var(--cs-radius)",
    forcedColorAdjust: "none",
    inset: 0,
    position: "absolute",
  },
  shadowOverlay: {
    borderRadius: "var(--cs-radius)",
    boxShadow: "inset 0 0 0 0.0625rem rgba(0, 0, 0, 0.1)",
    inset: 0,
    position: "absolute",
  },
  colorOverlay: {
    borderRadius: "var(--cs-radius)",
    forcedColorAdjust: "none",
    inset: 0,
    position: "absolute",
  },
  childrenOverlay: {
    alignItems: "center",
    borderRadius: "var(--cs-radius)",
    display: "flex",
    inset: 0,
    justifyContent: "center",
    position: "absolute",
  },
});

export type ColorSwatchProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** Any CSS colour, written with no comment and no backslash. A translucent one shows a checkerboard through it. It gives the swatch no accessible name: name a button or a link with `aria-label` or text children, and a swatch whose colour tells something with `role="img"` and `aria-label`. */
    color: string;
    /** The width and the height: a number of pixels or any CSS length. */
    size?: VariableProp<typeof colorSwatchVariables, "cs-size">;
    /** A key of the `radius` scale, a number of pixels or any CSS length. The swatch is a circle without it. */
    radius?: VariableProp<typeof colorSwatchVariables, "cs-radius">;
    /** Draws a thin dark line inside the edge, so that a light swatch shows on a background of the same colour. */
    withShadow?: boolean;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<ColorSwatchProps>(colorSwatchVariables)({
  component: "div",
  withShadow: true,
});

const rootVariables = rootVariablesOf(colorSwatchVariables, defaults, {
  variables: { "cs-radius": "radius", "cs-size": "size" },
});

export function ColorSwatch<T extends ValidComponent = "div">(
  props: ColorSwatchProps<T>,
): JSX.Element;
export function ColorSwatch(props: ColorSwatchProps): JSX.Element;
export function ColorSwatch<T extends ValidComponent = "div">(rawProps: ColorSwatchProps<T>) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(colorSwatchVariables, styles, props, {
    keep: ["color", "withShadow", "children"],
    ...rootVariables,
    isPressable: () => isLinkOrButton(props),
    mod: () => sizeMod(props.size),
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  const alphaOverlay = part("alphaOverlay");
  const shadowOverlay = part("shadowOverlay");
  const colorOverlay = part("colorOverlay", () => {
    const color = isWritableValue(props.color) ? props.color : undefined;
    return {
      style: {
        [shownColor]: color,
        "background-color": color === undefined ? undefined : `var(${shownColor})`,
      },
    };
  });
  return (
    <Root {...root}>
      <span {...alphaOverlay} />
      <span {...colorOverlay} />
      <Show when={props.withShadow}>
        <span {...shadowOverlay} />
      </Show>
      <span {...part("childrenOverlay")}>{props.children}</span>
    </Root>
  );
}

ColorSwatch.classes = {
  root: stableClass("ColorSwatch", "root"),
  alphaOverlay: stableClass("ColorSwatch", "alphaOverlay"),
  shadowOverlay: stableClass("ColorSwatch", "shadowOverlay"),
  colorOverlay: stableClass("ColorSwatch", "colorOverlay"),
  childrenOverlay: stableClass("ColorSwatch", "childrenOverlay"),
};
ColorSwatch.varsResolver = varsResolverOf(colorSwatchVariables, defaults, rootVariables);
ColorSwatch.extend = extend<ColorSwatchProps>;
const generic: <T extends ValidComponent = "div">(props: ColorSwatchProps<T>) => JSX.Element =
  ColorSwatch;
ColorSwatch.withProps = withProps(generic);
