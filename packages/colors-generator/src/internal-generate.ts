import { type Given, readColor, type Shade } from "#/src/internal-color-space.ts";
import { type Shades, shadesOf, type Tuning } from "#/src/internal-shades.ts";
import type { GenerateColorsOptions, GeneratedColors } from "#/src/types.ts";

const defaults = {
  baseShade: "auto",
  lightest: 0.97,
  darkest: 0.4,
  lightestChroma: 0.1,
  darkestChroma: 0.55,
  hueShift: 0,
} as const satisfies Tuning;

export function tenOf(shades: readonly Given[], write: (shade: Given) => string): GeneratedColors {
  const [a = "", b = "", c = "", d = "", e = "", f = "", g = "", h = "", i = "", j = ""] =
    shades.map(write);
  return [a, b, c, d, e, f, g, h, i, j];
}

export function shadesFrom(color: string, options: GenerateColorsOptions): Shades {
  const given = readColor(color);
  if (given === undefined) {
    throw new Error(
      `"${color}" is no colour that can be read. Give a hex, rgb(), hsl() or oklch() colour, or a CSS colour name, and not a variable.`,
    );
  }
  const read = (key: Exclude<keyof Tuning, "baseShade">) => {
    const value = options[key];
    return value !== undefined && Number.isFinite(value) ? value : defaults[key];
  };
  return shadesOf(given, {
    baseShade: options.baseShade ?? defaults.baseShade,
    lightest: read("lightest"),
    darkest: read("darkest"),
    lightestChroma: read("lightestChroma"),
    darkestChroma: read("darkestChroma"),
    hueShift: read("hueShift"),
  });
}

function oklchText(shade: Shade): string {
  return `oklch(${shade.l} ${shade.c} ${shade.h}${shade.alpha < 1 ? ` / ${shade.alpha}` : ""})`;
}

export function asOklch(given: Given): string {
  return oklchText(given.shade);
}
