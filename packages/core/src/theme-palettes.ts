import { isRecord } from "#/src/box-mod.ts";
import { isPalette, type Palette, primaryName } from "#/src/color-table.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { isCssColorKeyword } from "#/src/css-colors.ts";
import { isWritableValue } from "#/src/css-syntax.ts";
import { warnInTheBrowserDuringDevelopment } from "#/src/development-warning.ts";

export type OsechiColorsTuple = readonly [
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
  ...string[],
];

const virtualMark = "osechi-virtual-color";

export type OsechiVirtualColor = OsechiColorsTuple & {
  readonly name: string;
  readonly light: Palette;
  readonly dark: Palette;
};

export type ThemePalette =
  | { readonly kind: "shades"; readonly shades: OsechiColorsTuple }
  | { readonly kind: "virtual"; readonly light: string; readonly dark: string };

const tupleLength = 10;
const paletteName = /^[a-z][\w-]*$/i;

/** A palette for a theme's `colors` that takes the shades of `light` in the light scheme and those of `dark` in the dark scheme. Its ten shades point at the palette's own tokens, named by `name`. */
export function virtualColor(input: {
  name: string;
  light: Palette;
  dark: Palette;
}): OsechiVirtualColor {
  const shades = Array.from(
    { length: tupleLength },
    (_, shade) => `var(--osechi-color-${input.name}-${shade})`,
  );
  for (const [key, value] of [
    [virtualMark, true],
    ["name", input.name],
    ["light", input.light],
    ["dark", input.dark],
  ] as const) {
    Object.defineProperty(shades, key, { value, enumerable: false });
  }
  return shades as unknown as OsechiVirtualColor;
}

export function isVirtualColor(value: unknown): value is OsechiVirtualColor {
  return typeof value === "object" && value !== null && virtualMark in value;
}

function isColorsTuple(value: unknown): value is OsechiColorsTuple {
  return Array.isArray(value) && value.length >= tupleLength && value.every(isWritableValue);
}

function shadesOf(given: unknown): OsechiColorsTuple | undefined {
  return isColorsTuple(given) ? given : undefined;
}

function parsedPalette(
  name: string,
  given: unknown,
  shadeNames: ReadonlySet<string>,
): ThemePalette | undefined {
  if (
    !paletteName.test(name) ||
    name === primaryName ||
    (isCssColorKeyword(name) && !isPalette(name))
  ) {
    return undefined;
  }
  if (isVirtualColor(given)) {
    const named = (palette: string) =>
      palette !== name && (isPalette(palette) || shadeNames.has(palette));
    return named(given.light) && named(given.dark)
      ? { kind: "virtual", light: given.light, dark: given.dark }
      : undefined;
  }
  const shades = shadesOf(given);
  return shades === undefined ? undefined : { kind: "shades", shades };
}

/** The palettes of a theme's `colors` keyed by name, each a list of ten or more colours or a virtual colour over two palettes. An entry that is neither, or whose name is no identifier, is `primary` or is a CSS colour keyword that names no library palette, is left out with a development warning. */
export function themePalettesOf(theme: OsechiTheme): ReadonlyMap<string, ThemePalette> {
  const given: unknown = theme.colors;
  if (!isRecord(given)) return new Map();
  const entries = Object.entries(given);
  const shadeNames = new Set(
    entries.flatMap(([name, value]) => (shadesOf(value) === undefined ? [] : [name])),
  );
  const palettes = new Map<string, ThemePalette>();
  for (const [name, value] of entries) {
    const palette = parsedPalette(name, value, shadeNames);
    if (palette === undefined) {
      warnInTheBrowserDuringDevelopment(
        () =>
          `theme.colors.${name} is neither a list of ten or more colours nor a virtual colour over two other palettes, or its name is no palette name, so the theme writes no palette for it.`,
      );
    } else {
      palettes.set(name, palette);
    }
  }
  return palettes;
}

export function isPaletteOf(theme: OsechiTheme): (name: string) => boolean {
  const palettes = themePalettesOf(theme);
  return (name) => isPalette(name) || palettes.has(name);
}
