import { contrastShade, paletteToken } from "#/packages/core/src/color-table.ts";
import {
  bothSchemes,
  componentPart,
  excused,
  inPalette,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

const indicator = componentPart("Indicator", "indicator", "default");

export const indicatorContrast: PartContrast = {
  exceptions: [
    ...(["primary", "blue", "red"] as const).flatMap((palette) =>
      excused(
        "text",
        paletteToken(palette, contrastShade),
        paletteToken(palette, "6"),
        bothSchemes,
        inPalette(palette, indicator),
      ),
    ),
    ...(
      [
        ["gray", bothSchemes],
        ["green", ["light"]],
        ["lime", ["light"]],
        ["yellow", ["light"]],
      ] as const
    ).flatMap(([palette, schemes]) =>
      excused(
        "edge",
        "--osechi-color-body",
        paletteToken(palette, "6"),
        schemes,
        inPalette(palette, indicator),
      ),
    ),
  ],
};
