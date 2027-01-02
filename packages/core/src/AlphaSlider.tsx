import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import { alphaSliderVariables } from "#/src/AlphaSlider.variables.ts";
import { checkerboard } from "#/src/checkerboard.stylex.ts";
import { colorSliderLook } from "#/src/color-slider-look.ts";
import {
  colorSliderKeys,
  type ColorSliderOwnProps,
  colorSliderRings,
  ColorSliderTrack,
  createColorSlider,
  gradientBetweenCaps,
  innerLine,
} from "#/src/color-slider.tsx";
import { isWritableValue } from "#/src/css-syntax.ts";
import { isNamedSize } from "#/src/named-size.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const shownColor = "--osechic-slider-color";

const own = stylex.create({ root: {}, sliderOverlay: {}, thumb: {} });

const styles = withSharedLook(colorSliderLook, own);

export type AlphaSliderProps = ElementProps<
  "div",
  typeof styles,
  ColorSliderOwnProps & {
    /** The opacity, from 0 to 1. `onChange` and `onChangeEnd` get it rounded to two decimals. */
    value: number;
    /** Any CSS colour, written with no comment and no backslash, which the track fades into. */
    color: string;
  }
>;

const checkers = {
  "--color-slider-image": checkerboard.image,
  "--color-slider-tile": checkerboard.size,
};
const fade = gradientBetweenCaps(["transparent", `var(${shownColor})`]);
const trackOf = (color: string | undefined): JSX.CSSProperties => ({
  [shownColor]: color,
  "--color-slider-image": color === undefined ? undefined : fade,
});
const thumbOver = (color: string | undefined, alpha: number): JSX.CSSProperties => {
  const tint = `color-mix(in srgb, ${color} ${alpha * 100}%, transparent)`;
  return {
    "--color-slider-thumb-image":
      color === undefined ? undefined : `linear-gradient(${tint}, ${tint}), ${checkerboard.image}`,
  };
};
const hundredths = (value: number) => Math.round(value * 100) / 100;

const defaults = defaultsOf<AlphaSliderProps>(alphaSliderVariables)({
  focusable: true,
  look: "thick",
  size: "md",
});

const rootVariables = rootVariablesOf(alphaSliderVariables, defaults, {
  variables: { "cp-thumb-size": ({ size }) => (isNamedSize(size) ? undefined : size) },
});

export function AlphaSlider(rawProps: AlphaSliderProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(alphaSliderVariables, styles, props, {
    keep: [...colorSliderKeys, "color"],
    ...rootVariables,
    mod: () => [sizeMod(props.size), { alpha: true, look: props.look }],
    ring: colorSliderRings,
  });
  const color = () => (isWritableValue(props.color) ? props.color : undefined);
  const overlays = () => [checkers, trackOf(color()), innerLine];
  const slider = createColorSlider({
    props,
    max: 1,
    rounded: hundredths,
    valueText: (alpha) => `${Math.round(alpha * 100)}%`,
  });
  return (
    <div {...root} {...slider.attributes} ref={slider.ref} onKeyDown={slider.onKeyDown}>
      <ColorSliderTrack
        slider={slider}
        part={part}
        overlays={overlays()}
        look={props.look}
        thumbStyle={(alpha) => (props.look === "thin" ? thumbOver(color(), alpha) : {})}
      />
    </div>
  );
}

AlphaSlider.classes = {
  root: stableClass("AlphaSlider", "root"),
  sliderOverlay: stableClass("AlphaSlider", "sliderOverlay"),
  thumb: stableClass("AlphaSlider", "thumb"),
};
AlphaSlider.varsResolver = varsResolverOf(alphaSliderVariables, defaults, rootVariables);
AlphaSlider.extend = extend<AlphaSliderProps>;
AlphaSlider.withProps = withProps(AlphaSlider);
