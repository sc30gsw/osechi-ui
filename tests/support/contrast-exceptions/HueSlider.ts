import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const hueSliderContrast: PartContrast = {
  exceptions: ["default", '[data-look="thin"]'].flatMap((shownIn) =>
    excused(
      "edge",
      "white",
      "--osechi-color-body",
      ["light"],
      componentPart("HueSlider", "thumb", shownIn),
    ),
  ),
};
