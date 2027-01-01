import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const rangeSliderContrast: PartContrast = {
  exceptions: excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("RangeSlider", "markLabel", "default"),
  ),
  drawnOverAPart: ["default", '[data-variant="filled"]', '[data-variant="white"]'].map(
    (shownIn) => ({ component: "RangeSlider", name: "thumb", part: "thumb::before", shownIn }),
  ),
};
