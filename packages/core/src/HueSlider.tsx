import { sizeMod } from "#/src/box-mod.ts";
import {
  colorSliderKeys,
  styles,
  type ColorSliderProps,
  colorSliderRings,
  ColorSliderRoot,
  gradientBetweenCaps,
  innerLine,
} from "#/src/color-slider.tsx";
import { hueSliderVariables } from "#/src/HueSlider.variables.ts";
import { isNamedSize } from "#/src/named-size.ts";
import { createParts, defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

export type HueSliderProps = ColorSliderProps<{
  /** The hue in degrees, from 0 to 360. */
  value: number;
}>;

const fullColor = (hue: number) => `hsl(${hue}, 100%, 50%)`;

const overlays = [
  { "--color-slider-image": gradientBetweenCaps([0, 60, 120, 180, 240, 300, 360].map(fullColor)) },
  innerLine,
];

const defaults = defaultsOf<HueSliderProps>(hueSliderVariables)({ focusable: true, size: "md" });

export function HueSlider(rawProps: HueSliderProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(hueSliderVariables, styles, props, {
    keep: colorSliderKeys,
    variables: { "cp-thumb-size": () => (isNamedSize(props.size) ? undefined : props.size) },
    mod: () => [sizeMod(props.size), { hue: true }],
    ring: colorSliderRings,
  });
  return (
    <ColorSliderRoot
      props={props}
      root={root}
      part={part}
      max={360}
      rounded={Math.round}
      valueText={(hue) => `${Math.round(hue)}°`}
      overlays={overlays}
      thumbColor={fullColor}
    />
  );
}

HueSlider.classes = {
  root: stableClass("HueSlider", "root"),
  sliderOverlay: stableClass("HueSlider", "sliderOverlay"),
  thumb: stableClass("HueSlider", "thumb"),
};
HueSlider.extend = extend<HueSliderProps>;
HueSlider.withProps = withProps(HueSlider);
