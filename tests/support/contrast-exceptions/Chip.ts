import {
  border,
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";
import { stableClass } from "#/packages/core/src/stable-class.ts";

const label = stableClass("Chip", "label");

export const chipContrast: PartContrast = {
  exceptions: [
    ...excused(
      "edge",
      border,
      "--osechi-color-body",
      bothSchemes,
      componentPart("Chip", "label", '[data-variant="outline"]'),
    ),
    ...["hover", "active"].flatMap((state) =>
      excused(
        "edge",
        border,
        "--osechi-color-default",
        bothSchemes,
        componentPart("Chip", "label", `:has(> :enabled:${state})[data-variant="outline"]`),
      ),
    ),
  ],
  labels: [label, `${label} > span`],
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
