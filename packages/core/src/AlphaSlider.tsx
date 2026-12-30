import { sizeMod } from "#/src/box-mod.ts";
import { alphaSliderVariables } from "#/src/AlphaSlider.variables.ts";
import { checkerboard } from "#/src/checkerboard.stylex.ts";
import {
  colorSliderKeys,
  styles,
  type ColorSliderProps,
  colorSliderRings,
  ColorSliderRoot,
  gradientBetweenCaps,
  innerLine,
} from "#/src/color-slider.tsx";
import { isWritableValue } from "#/src/css-syntax.ts";
import { isNamedSize } from "#/src/named-size.ts";
import { createParts, defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

const shownColor = "--osechic-slider-color";

export type AlphaSliderProps = ColorSliderProps<{
  /** The opacity, from 0 to 1. `onChange` and `onChangeEnd` get it with two decimals. */
  value: number;
  /** Any CSS colour, written with no comment and no backslash, which the track fades into. */
  color: string;
}>;

const checkers = {
  "--color-slider-image": checkerboard.image,
  "--color-slider-tile": checkerboard.size,
};
const fade = gradientBetweenCaps(["transparent", `var(${shownColor})`]);
const hundredths = (value: number) => Math.round(value * 100) / 100;

const defaults = defaultsOf<AlphaSliderProps>(alphaSliderVariables)({
  focusable: true,
  size: "md",
});

export function AlphaSlider(rawProps: AlphaSliderProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(alphaSliderVariables, styles, props, {
    keep: [...colorSliderKeys, "color"],
    variables: { "cp-thumb-size": () => (isNamedSize(props.size) ? undefined : props.size) },
    mod: () => [sizeMod(props.size), { alpha: true }],
    ring: colorSliderRings,
  });
  const overlays = () => {
    const color = isWritableValue(props.color) ? props.color : undefined;
    return [
      checkers,
      { [shownColor]: color, "--color-slider-image": color === undefined ? undefined : fade },
      innerLine,
    ];
  };
  return (
    <ColorSliderRoot
      props={props}
      root={root}
      part={part}
      max={1}
      rounded={hundredths}
      valueText={(alpha) => `${Math.round(alpha * 100)}%`}
      overlays={overlays()}
    />
  );
}

AlphaSlider.classes = {
  root: stableClass("AlphaSlider", "root"),
  sliderOverlay: stableClass("AlphaSlider", "sliderOverlay"),
  thumb: stableClass("AlphaSlider", "thumb"),
};
AlphaSlider.extend = extend<AlphaSliderProps>;
AlphaSlider.withProps = withProps(AlphaSlider);
