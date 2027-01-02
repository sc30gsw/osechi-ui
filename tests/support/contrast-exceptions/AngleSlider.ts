import { componentPart, excused, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const angleSliderContrast: PartContrast = {
  exceptions: excused(
    "text",
    "--osechi-color-muted",
    "--osechi-color-body",
    ["light"],
    componentPart("AngleSlider", "mark::after", "default"),
  ),
};
