import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import { hueChannel, hueOverlays, hueThumb } from "#/src/color-channels.ts";
import { colorSliderLook } from "#/src/color-slider-look.ts";
import {
  colorSliderKeys,
  type ColorSliderOwnProps,
  colorSliderRings,
  ColorSliderTrack,
  createColorSlider,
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

const defaults = defaultsOf<HueSliderProps>(hueSliderVariables)({
  focusable: true,
  look: "thick",
  size: "md",
});

export function HueSlider(rawProps: HueSliderProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(hueSliderVariables, styles, props, {
    keep: colorSliderKeys,
    variables: { "cp-thumb-size": () => (isNamedSize(props.size) ? undefined : props.size) },
    mod: () => [sizeMod(props.size), { hue: true, look: props.look }],
    ring: colorSliderRings,
  });
  const slider = createColorSlider({ props, ...hueChannel });
  return (
    <div {...root} {...slider.attributes} ref={slider.ref} onKeyDown={slider.onKeyDown}>
      <ColorSliderTrack
        slider={slider}
        part={part}
        overlays={hueOverlays}
        look={props.look}
        thumbStyle={hueThumb}
      />
    </div>
  );
}

HueSlider.classes = {
  root: stableClass("HueSlider", "root"),
  sliderOverlay: stableClass("HueSlider", "sliderOverlay"),
  thumb: stableClass("HueSlider", "thumb"),
};
HueSlider.extend = extend<HueSliderProps>;
HueSlider.withProps = withProps(HueSlider);
