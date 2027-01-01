import { asOklch, shadesFrom, tenOf } from "#/src/internal-generate.ts";
import type { GenerateColorsOptions, GeneratedColors } from "#/src/types.ts";

/**
 * Makes the ten shades that a theme's `colors` asks for out of one colour. The given colour is one
 * of them, unchanged when a screen of the sRGB range can show it, and each shade keeps its opacity.
 * A solid part draws shade 6 by default, so give `baseShade: 6` to draw it in the given colour.
 * @example
 * createTheme({ colors: { brand: generateColors("#e11d48", { baseShade: 6 }) } });
 */
export function generateColors(
  color: string,
  options: GenerateColorsOptions = {},
): GeneratedColors {
  return tenOf(shadesFrom(color, options).shades, asOklch);
}
