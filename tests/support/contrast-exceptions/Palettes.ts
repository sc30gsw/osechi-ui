import { type Palette, contrastShade, paletteToken } from "#/packages/core/src/color-table.ts";
import {
  border,
  bothSchemes,
  excused,
  inVariant,
  variantPart,
  type PartContrast,
  type Scheme,
} from "#/tests/support/contrast-parts.ts";

const filledEdgesOnThePage: readonly (readonly [Palette, readonly Scheme[]])[] = [
  ["gray", bothSchemes],
  ["green", ["light"]],
  ["lime", ["light"]],
  ["yellow", ["light"]],
];

export const palettesContrast: PartContrast = {
  exceptions: [
    ...(["primary", "blue"] as const).flatMap((palette) => [
      ...inVariant(palette, "filled", [
        [contrastShade, "6", bothSchemes],
        [contrastShade, "7", bothSchemes],
      ]),
      ...inVariant(palette, "light", [["9", "2", ["light"]]]),
      ...inVariant(palette, "gradient", [[contrastShade, "6", bothSchemes]]),
    ]),
    ...inVariant("red", "filled", [
      [contrastShade, "6", bothSchemes],
      [contrastShade, "7", bothSchemes],
    ]),
    ...inVariant("red", "gradient", [[contrastShade, "6", bothSchemes]]),
    ...inVariant("green", "light", [
      ["9", "1", ["light"]],
      ["9", "2", ["light"]],
    ]),
    ...inVariant("green", "subtle", [["9", "1", ["light"]]]),
    ...excused(
      "edge",
      border,
      "--osechi-color-surface",
      bothSchemes,
      variantPart(undefined, "default"),
    ),
    ...excused(
      "edge",
      border,
      "--osechi-color-body",
      bothSchemes,
      variantPart(undefined, "default"),
    ),
    ...excused(
      "edge",
      border,
      "--osechi-color-surface",
      bothSchemes,
      variantPart(undefined, "dot"),
    ),
    ...filledEdgesOnThePage.flatMap(([palette, schemes]) =>
      excused(
        "edge",
        paletteToken(palette, "6"),
        "--osechi-color-body",
        schemes,
        variantPart(palette, "filled"),
      ),
    ),
  ],
};
