import { fixture } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { colorSliderLooks } from "#/spec/look/color-slider.ts";

export const hueSliderLook: LookSpec = colorSliderLooks(
  fixture("HueSlider", { value: 120, "aria-label": "Hue" }),
);
