import { contrastShade, paletteToken } from "#/packages/core/src/color-table.ts";
import { stableClass } from "#/packages/core/src/stable-class.ts";
import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const monthContrast: PartContrast = {
  exceptions: [
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("Month", "weekNumber", "default"),
    ),
    ...excused(
      "text",
      paletteToken("primary", contrastShade),
      paletteToken("primary", "6"),
      bothSchemes,
      componentPart("Month", "weekNumber", '[data-week="selected"]'),
    ),
    ...excused(
      "text",
      paletteToken("primary", contrastShade),
      paletteToken("primary", "7"),
      bothSchemes,
      componentPart("Month", "weekNumber", '[data-week="selected"][data-week-hovered]'),
    ),
  ],
  labels: [stableClass("Month", "weekControl")],
};
