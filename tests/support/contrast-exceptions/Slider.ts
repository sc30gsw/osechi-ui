import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const sliderContrast: PartContrast = {
  exceptions: excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("Slider", "markLabel", "default"),
  ),
  drawnOverAPart: ["default", '[data-variant="filled"]', '[data-variant="white"]'].map(
    (shownIn) => ({ component: "Slider", name: "thumb", part: "thumb::before", shownIn }),
  ),
};
