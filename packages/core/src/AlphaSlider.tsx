import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import { alphaSliderVariables } from "#/src/AlphaSlider.variables.ts";
import { alphaChannel, alphaOverlays, alphaThumb } from "#/src/color-channels.ts";
import { colorSliderLook } from "#/src/color-slider-look.ts";
import {
  colorSliderKeys,
  type ColorSliderOwnProps,
  colorSliderRings,
  ColorSliderTrack,
  createColorSlider,
} from "#/src/color-slider.tsx";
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

const defaults = defaultsOf<AlphaSliderProps>(alphaSliderVariables)({
  focusable: true,
  look: "thick",
  size: "md",
});

export function AlphaSlider(rawProps: AlphaSliderProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(alphaSliderVariables, styles, props, {
    keep: [...colorSliderKeys, "color"],
    variables: { "cp-thumb-size": () => (isNamedSize(props.size) ? undefined : props.size) },
    mod: () => [sizeMod(props.size), { alpha: true, look: props.look }],
    ring: colorSliderRings,
  });
  const slider = createColorSlider({ props, ...alphaChannel });
  return (
    <div {...root} {...slider.attributes} ref={slider.ref} onKeyDown={slider.onKeyDown}>
      <ColorSliderTrack
        slider={slider}
        part={part}
        overlays={alphaOverlays(props.color)}
        look={props.look}
        thumbStyle={(alpha) => (props.look === "thin" ? alphaThumb(props.color, alpha) : {})}
      />
    </div>
  );
}

AlphaSlider.classes = {
  root: stableClass("AlphaSlider", "root"),
  sliderOverlay: stableClass("AlphaSlider", "sliderOverlay"),
  thumb: stableClass("AlphaSlider", "thumb"),
};
AlphaSlider.extend = extend<AlphaSliderProps>;
AlphaSlider.withProps = withProps(AlphaSlider);
