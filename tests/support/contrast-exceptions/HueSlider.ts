import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const hueSliderContrast: PartContrast = {
  exceptions: excused(
    "edge",
    "white",
    "--osechi-color-body",
    ["light"],
    componentPart("HueSlider", "thumb", "default"),
  ),
};
