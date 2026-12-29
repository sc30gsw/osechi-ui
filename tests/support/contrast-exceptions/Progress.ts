import { contrastShade, paletteToken } from "#/packages/core/src/color-table.ts";
import { stableClass } from "#/packages/core/src/stable-class.ts";
import {
  bothSchemes,
  excused,
  inPalette,
  rootOf,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const progressContrast: PartContrast = {
  exceptions: (["primary", "blue", "red"] as const).flatMap((palette) =>
    excused(
      "text",
      paletteToken(palette, contrastShade),
      paletteToken(palette, "6"),
      bothSchemes,
      inPalette(palette, rootOf("ProgressSection")),
    ),
  ),
  labels: [stableClass("ProgressLabel", "root")],
};
