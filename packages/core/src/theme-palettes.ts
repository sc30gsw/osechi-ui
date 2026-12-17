import { isRecord } from "#/src/box-mod.ts";
import {
  isLibraryClass,
  isPalette,
  type Palette,
  paletteClass,
  paletteToken,
  primaryName,
  shadeNumbers,
  shades,
} from "#/src/color-table.ts";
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

const virtualMark = "osechi-virtual-color" as const;

export type OsechiVirtualColor = readonly string[] & {
  readonly [virtualMark]: true;
  readonly name: string;
  readonly light: Palette;
  readonly dark: Palette;
};

export type ThemePalette =
  | { readonly kind: "shades"; readonly shades: OsechiColorsTuple }
  | { readonly kind: "virtual"; readonly light: string; readonly dark: string };

const paletteName = /^[a-z][\w-]*$/i;

/** A palette for a theme's `colors` that takes the shades of `light` in the light scheme and those of `dark` in the dark scheme. Its ten shades point at the palette's own tokens, named by `name`. */
export function virtualColor(input: {
  name: string;
  light: Palette;
  dark: Palette;
}): OsechiVirtualColor {
  const shades = shadeNumbers.map((shade) => `var(${paletteToken(input.name, shade)})`);
  markVirtual(shades, input);
  return shades;
}

function markVirtual(
  shades: string[],
  input: { name: string; light: Palette; dark: Palette },
): asserts shades is string[] & OsechiVirtualColor {
  Object.defineProperties(shades, {
    [virtualMark]: { value: true },
    name: { value: input.name },
    light: { value: input.light },
    dark: { value: input.dark },
  });
}

export function isVirtualColor(value: unknown): value is OsechiVirtualColor {
  return typeof value === "object" && value !== null && virtualMark in value;
}

function isColorsTuple(value: unknown): value is OsechiColorsTuple {
  return (
    Array.isArray(value) && value.length >= shadeNumbers.length && value.every(isWritableValue)
  );
}

function shadesOf(given: unknown): OsechiColorsTuple | undefined {
  return isColorsTuple(given) ? given : undefined;
}

type PaletteRegistry = ReadonlyMap<string, ThemePalette>;

type Parsed = {
  readonly entries: readonly (readonly [string, unknown])[];
  readonly palettes: PaletteRegistry;
};

const noPalettes: PaletteRegistry = new Map();
const parsedColors = new WeakMap<object, Parsed>();

function isPaletteName(name: string): boolean {
  return (
    paletteName.test(name) &&
    name !== primaryName &&
    !isLibraryClass(paletteClass(name)) &&
    (!isCssColorKeyword(name) || isPalette(name))
  );
}

function parsedPalette(
  name: string,
  given: unknown,
  shadeNames: ReadonlySet<string>,
): ThemePalette | undefined {
  if (!isPaletteName(name)) return undefined;
  if (isVirtualColor(given)) {
    const named = (palette: string) =>
      palette !== name && (isPalette(palette) || shadeNames.has(palette));
    return named(given.light) && named(given.dark)
      ? { kind: "virtual", light: given.light, dark: given.dark }
      : undefined;
  }
  const tuple = shadesOf(given);
  return tuple === undefined || namesItself(name, tuple)
    ? undefined
    : { kind: "shades", shades: tuple };
}

function namesItself(name: string, given: readonly string[]): boolean {
  const ownTokens = shades.map((shade) => new RegExp(`${paletteToken(name, shade)}(?![\\w-])`));
  return given.some((value) => ownTokens.some((token) => token.test(value)));
}

function parsePalettes(
  colors: Readonly<Record<string, unknown>>,
  warnsAbout: (name: string) => boolean,
): PaletteRegistry {
  const entries = Object.entries(colors);
  const shadeNames = new Set(
    entries.flatMap(([name, value]) =>
      isPaletteName(name) && shadesOf(value) !== undefined ? [name] : [],
    ),
  );
  const palettes = new Map<string, ThemePalette>();
  for (const [name, value] of entries) {
    const palette = parsedPalette(name, value, shadeNames);
    if (palette !== undefined) {
      palettes.set(name, palette);
    } else if (warnsAbout(name)) {
      warnInTheBrowserDuringDevelopment(
        () =>
          `theme.colors.${name} is neither a list of ten or more colours nor a virtual colour over two other palettes, or its name is no palette name, so the theme writes no palette for it.`,
      );
    }
  }
  return palettes;
}

function remembered(
  colors: Readonly<Record<string, unknown>>,
  warnsAbout: (name: string) => boolean,
): PaletteRegistry {
  const palettes = parsePalettes(colors, warnsAbout);
  parsedColors.set(colors, { entries: Object.entries(colors), palettes });
  return palettes;
}

function isCurrent(parsed: Parsed, colors: Readonly<Record<string, unknown>>): boolean {
  const entries = Object.entries(colors);
  return (
    entries.length === parsed.entries.length &&
    entries.every(([name, value], index) => {
      const [before, given] = parsed.entries[index] ?? [];
      return name === before && value === given;
    })
  );
}

export function themePalettesOf(theme: OsechiTheme): PaletteRegistry {
  const colors: unknown = theme.colors;
  if (!isRecord(colors)) return noPalettes;
  const parsed = parsedColors.get(colors);
  return parsed !== undefined && isCurrent(parsed, colors)
    ? parsed.palettes
    : remembered(colors, () => true);
}

export function rememberMergedPalettes(
  merged: Readonly<Record<string, unknown>>,
  own: Readonly<Record<string, unknown>>,
): void {
  remembered(merged, (name) => Object.hasOwn(own, name));
}

export function isPaletteOf(theme: OsechiTheme): (name: string) => boolean {
  const palettes = themePalettesOf(theme);
  return (name) => isPalette(name) || palettes.has(name);
}
