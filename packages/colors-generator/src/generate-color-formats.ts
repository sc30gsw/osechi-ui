import { written, type WrittenFormat } from "#/src/internal-color-space.ts";
import { asOklch, shadesFrom, tenOf } from "#/src/internal-generate.ts";
import type { ShadeNumber } from "#/src/internal-shades.ts";
import type { GenerateColorsOptions, GeneratedColors } from "#/src/types.ts";

/**
 * The shades of `generateColorsMap`, written as `oklch()`, hex, `rgb()` and `hsl()` too, for
 * a tool or a file that does not read `oklch()`.
 * @example
 * generateColorFormats("#e11d48").formats.hex;
 */
export function generateColorFormats(
  color: string,
  options: GenerateColorsOptions = {},
): {
  baseColorIndex: ShadeNumber;
  colors: GeneratedColors;
  formats: Record<"oklch" | "hex" | "rgb" | "hsl", GeneratedColors>;
} {
  const { base, shades } = shadesFrom(color, options);
  const colors = tenOf(shades, asOklch);
  const as = (format: WrittenFormat) => tenOf(shades, (shade) => written(format, shade));
  return {
    baseColorIndex: base,
    colors,
    formats: { oklch: colors, hex: as("hex"), rgb: as("rgb"), hsl: as("hsl") },
  };
}
