import { fixture } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { colorSliderLooks } from "#/spec/look/color-slider.ts";

export const alphaSliderLook: LookSpec = colorSliderLooks(
  fixture("AlphaSlider", { value: 0.5, color: "#ff0000", "aria-label": "Opacity" }),
);
