import { asOklch, shadesFrom, tenOf } from "#/src/internal-generate.ts";
import type { ShadeNumber } from "#/src/internal-shades.ts";
import type { GenerateColorsOptions, GeneratedColors } from "#/src/types.ts";

/**
 * The shades of `generateColors`, and the number of the one that is the given colour.
 * @example
 * const { baseColorIndex, colors } = generateColorsMap("#e11d48");
 */
export function generateColorsMap(
  color: string,
  options: GenerateColorsOptions = {},
): { baseColorIndex: ShadeNumber; colors: GeneratedColors } {
  const { base, shades } = shadesFrom(color, options);
  return { baseColorIndex: base, colors: tenOf(shades, asOklch) };
}
