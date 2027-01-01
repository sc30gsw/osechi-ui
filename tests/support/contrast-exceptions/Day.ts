import { contrastShade, paletteToken } from "#/packages/core/src/color-table.ts";
import {
  bothSchemes,
  componentPart,
  excused,
  rootPart,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const dayContrast: PartContrast = {
  exceptions: [
    ...excused(
      "text",
      paletteToken("primary", contrastShade),
      paletteToken("primary", "6"),
      bothSchemes,
      componentPart("Day", rootPart, "[data-selected]"),
    ),
    ...excused(
      "text",
      paletteToken("primary", contrastShade),
      paletteToken("primary", "7"),
      bothSchemes,
      componentPart("Day", rootPart, "[data-selected]:hover:not(:disabled, [data-static])"),
    ),
    ...excused(
      "text",
      paletteToken("primary", contrastShade),
      paletteToken("primary", "7"),
      bothSchemes,
      componentPart("Day", rootPart, "[data-selected][data-week-hovered]"),
    ),
    ...excused(
      "text",
      paletteToken("primary", "9"),
      paletteToken("primary", "2"),
      ["light"],
      componentPart(
        "Day",
        rootPart,
        "[data-highlight-today][data-today]:not([data-selected]):not([data-in-range]):hover:not(:disabled, [data-static], [data-disabled])",
      ),
    ),
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart(
        "Day",
        rootPart,
        "[data-outside]:not([data-selected]):not([data-highlight-today][data-today]:not([data-in-range]))",
      ),
    ),
  ],
};
