import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const alphaSliderContrast: PartContrast = {
  exceptions: excused(
    "edge",
    "white",
    "--osechi-color-body",
    ["light"],
    componentPart("AlphaSlider", "thumb", "default"),
  ),
};
