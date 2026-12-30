import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const radioContrast: PartContrast = {
  exceptions: excused(
    "edge",
    border,
    "--osechi-color-body",
    bothSchemes,
    componentPart("Radio", "radio", "default"),
  ),
  drawnOverAPart: [
    { component: "Radio", name: "icon", part: "radio", shownIn: ":checked" },
    { component: "RadioIndicator", name: "icon", part: "root", shownIn: "[data-checked]" },
  ],
};
