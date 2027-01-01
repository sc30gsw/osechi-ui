import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const alphaSliderContrast: PartContrast = {
  exceptions: ["default", '[data-look="thin"]'].flatMap((shownIn) =>
    excused(
      "edge",
      "white",
      "--osechi-color-body",
      ["light"],
      componentPart("AlphaSlider", "thumb", shownIn),
    ),
  ),
};
