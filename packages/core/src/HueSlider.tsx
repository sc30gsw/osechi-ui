import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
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
import { hueSliderVariables } from "#/src/HueSlider.variables.ts";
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

const own = stylex.create({ root: {}, sliderOverlay: {}, thumb: {} });

const styles = withSharedLook(colorSliderLook, own);

export type HueSliderProps = ElementProps<
  "div",
  typeof styles,
  ColorSliderOwnProps & {
    /** The hue in degrees, from 0 to 360. `onChange` and `onChangeEnd` get it rounded to a whole degree. */
    value: number;
  }
>;

const fullColor = (hue: number) => `hsl(${hue}, 100%, 50%)`;

const overlays = [
  { "--color-slider-image": gradientBetweenCaps([0, 60, 120, 180, 240, 300, 360].map(fullColor)) },
  innerLine,
];

const defaults = defaultsOf<HueSliderProps>(hueSliderVariables)({
  focusable: true,
  look: "thick",
  size: "md",
});

const rootVariables = rootVariablesOf(hueSliderVariables, defaults, {
  variables: { "cp-thumb-size": ({ size }) => (isNamedSize(size) ? undefined : size) },
});

export function HueSlider(rawProps: HueSliderProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(hueSliderVariables, styles, props, {
    keep: colorSliderKeys,
    ...rootVariables,
    mod: () => [sizeMod(props.size), { hue: true, look: props.look }],
    ring: colorSliderRings,
  });
  const slider = createColorSlider({
    props,
    max: 360,
    rounded: Math.round,
    valueText: (hue) => `${Math.round(hue)}°`,
  });
  return (
    <div {...root} {...slider.attributes} ref={slider.ref} onKeyDown={slider.onKeyDown}>
      <ColorSliderTrack
        slider={slider}
        part={part}
        overlays={overlays}
        look={props.look}
        thumbStyle={(hue) => ({ "background-color": fullColor(hue) })}
      />
    </div>
  );
}

HueSlider.classes = {
  root: stableClass("HueSlider", "root"),
  sliderOverlay: stableClass("HueSlider", "sliderOverlay"),
  thumb: stableClass("HueSlider", "thumb"),
};
HueSlider.varsResolver = varsResolverOf(hueSliderVariables, defaults, rootVariables);
HueSlider.extend = extend<HueSliderProps>;
HueSlider.withProps = withProps(HueSlider);
