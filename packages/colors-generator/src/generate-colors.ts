import { type Given, readColor, written, type WrittenFormat } from "#/src/internal-color-space.ts";
import { type Shades, shadesOf } from "#/src/internal-shades.ts";

/** What {@link generateColors} and its companions may change about the ten shades. */
export type GenerateColorsOptions = {
  /**
   * The shade that is the given colour, from `0` to `9`. `"auto"` picks it by how light the
   * colour is for its hue, so a yellow lands on a lighter shade than a blue.
   * @default "auto"
   */
  baseShade?: number | "auto";
  /**
   * How light shade `0` is, from `0` to `1`.
   * @default 0.97
   */
  lightest?: number;
  /**
   * How light shade `9` is, from `0` to `1`.
   * @default 0.4
   */
  darkest?: number;
  /**
   * How vivid shade `0` is beside the given colour: `0` is grey and `1` as vivid.
   * @default 0.1
   */
  lightestChroma?: number;
  /**
   * How vivid shade `9` is beside the given colour: `0` is grey and `1` as vivid.
   * @default 0.55
   */
  darkestChroma?: number;
  /**
   * How many degrees the hue turns from shade `0` to shade `9`. The given colour keeps its hue.
   * @default 0
   */
  hueShift?: number;
};

/** Ten colours from the lightest to the darkest, as a theme's `colors` takes them. */
export type GeneratedColors = readonly [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
];

function tenOf(shades: readonly Given[], write: (shade: Given) => string): GeneratedColors {
  const [a = "", b = "", c = "", d = "", e = "", f = "", g = "", h = "", i = "", j = ""] =
    shades.map(write);
  return [a, b, c, d, e, f, g, h, i, j];
}

function shadesFrom(color: string, options: GenerateColorsOptions): Shades {
  const given = readColor(color);
  if (given === undefined) {
    throw new Error(
      `"${color}" is no colour that can be read. Give a hex, rgb(), hsl() or oklch() colour, or a CSS colour name, and not a variable.`,
    );
  }
  const {
    baseShade = "auto",
    lightest = 0.97,
    darkest = 0.4,
    lightestChroma = 0.1,
    darkestChroma = 0.55,
    hueShift = 0,
  } = options;
  return shadesOf(given, {
    baseShade,
    lightest,
    darkest,
    lightestChroma,
    darkestChroma,
    hueShift,
  });
}

function asOklch({ shade: { l, c, h, alpha } }: Given): string {
  return `oklch(${l} ${c} ${h}${alpha < 1 ? ` / ${alpha}` : ""})`;
}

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

/**
 * The shades of {@link generateColors}, and the number of the one that is the given colour.
 * @example
 * const { baseColorIndex, colors } = generateColorsMap("#e11d48");
 */
export function generateColorsMap(
  color: string,
  options: GenerateColorsOptions = {},
): { baseColorIndex: number; colors: GeneratedColors } {
  const { base, shades } = shadesFrom(color, options);
  return { baseColorIndex: base, colors: tenOf(shades, asOklch) };
}

/**
 * The shades of {@link generateColorsMap}, written as `oklch()`, hex, `rgb()` and `hsl()` too, for
 * a tool or a file that does not read `oklch()`.
 * @example
 * generateColorFormats("#e11d48").formats.hex;
 */
export function generateColorFormats(
  color: string,
  options: GenerateColorsOptions = {},
): {
  baseColorIndex: number;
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
