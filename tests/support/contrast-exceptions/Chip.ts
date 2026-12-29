import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";
import { stableClass } from "#/packages/core/src/stable-class.ts";

export const chipContrast: PartContrast = {
  exceptions: excused(
    "edge",
    border,
    "--osechi-color-body",
    bothSchemes,
    componentPart("Chip", "label", '[data-variant="outline"]'),
  ),
  labels: [stableClass("Chip", "label")],
  drawnOverAPart: [
    {
      component: "Chip",
      name: "iconWrapper",
      part: "label",
      shownIn: ":has(> :checked)",
      isText: true,
    },
  ],
};
