import { isRecord } from "#/src/box-mod.ts";
import {
  isLibraryClass,
  isPalette,
  monochromePalette,
  type Palette,
  paletteClass,
  paletteToken,
  primaryName,
  type ShadeCountOf,
  shadeNumbers,
  shadesOfTheLibrary,
} from "#/src/color-table.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { isCssColorKeyword } from "#/src/css-colors.ts";
import { isWritableValue } from "#/src/css-syntax.ts";
import { warnInTheBrowserDuringDevelopment } from "#/src/development-warning.ts";

/** @public */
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

/** @public */
export type OsechiVirtualColor = readonly string[] & {
  readonly [virtualMark]: true;
  readonly name: string;
  readonly light: Palette;
  readonly dark: Palette;
};

export type ThemePalette =
  | { readonly kind: "shades"; readonly shades: OsechiColorsTuple }
  | {
      readonly kind: "virtual";
      readonly light: string;
      readonly dark: string;
      readonly through: readonly string[];
    };

const paletteName = /^[a-z][\w-]*$/i;

/**
 * A palette for a theme's `colors` that takes the shades of `light` in the light scheme and those of `dark` in the dark scheme. Each may be another virtual colour of the same `colors`, which then gives the palette it takes in that scheme. Its ten shades point at the palette's own tokens, named by `name`.
 * @public
 */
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

/** @public */
export function isVirtualColor(value: unknown): value is OsechiVirtualColor {
  return typeof value === "object" && value !== null && virtualMark in value;
}

function isColorsTuple(value: unknown): value is OsechiColorsTuple {
  return (
    Array.isArray(value) && value.length >= shadeNumbers.length && value.every(isWritableValue)
  );
}

type PaletteRegistry = ReadonlyMap<string, ThemePalette>;

const warnedNames = new WeakMap<object, Set<string>>();

function isPaletteName(name: string): boolean {
  return (
    paletteName.test(name) &&
    name !== primaryName &&
    !isLibraryClass(paletteClass(name)) &&
    (!isCssColorKeyword(name) || isPalette(name))
  );
}

type GivenColors = Readonly<Record<string, unknown>>;

function parsedPalette(
  name: string,
  colors: GivenColors,
  above: readonly string[] = [],
): ThemePalette | undefined {
  if (!isPaletteName(name) || !Object.hasOwn(colors, name)) return undefined;
  const given = colors[name];
  if (isVirtualColor(given)) {
    return given.name === name ? parsedVirtual(given, colors, [...above, name]) : undefined;
  }
  return isColorsTuple(given) && !namesItself(name, given)
    ? { kind: "shades", shades: given }
    : undefined;
}

function parsedVirtual(
  given: OsechiVirtualColor,
  colors: GivenColors,
  above: readonly string[],
): ThemePalette | undefined {
  const followed = (scheme: "light" | "dark") => {
    const next: string = given[scheme];
    if (above.includes(next)) return undefined;
    const palette = parsedPalette(next, colors, above);
    if (palette?.kind === "virtual") return { end: palette[scheme], through: palette.through };
    return palette !== undefined || isPalette(next) ? { end: next, through: [] } : undefined;
  };
  const light = followed("light");
  const dark = followed("dark");
  if (light === undefined || dark === undefined) return undefined;
  const through = [given.light, given.dark, ...light.through, ...dark.through];
  return { kind: "virtual", light: light.end, dark: dark.end, through: [...new Set(through)] };
}

function namesItself(name: string, given: readonly string[]): boolean {
  const ownToken = new RegExp(`${paletteToken(name, "0").slice(0, -1)}(?:\\d+|contrast)(?![\\w-])`);
  return given.some((value) => ownToken.test(value));
}

function parsePalettes(colors: GivenColors): PaletteRegistry {
  return new Map(
    Object.keys(colors).flatMap((name) => {
      const palette = parsedPalette(name, colors);
      return palette === undefined ? [] : [[name, palette] as const];
    }),
  );
}

export function themePalettesOf(theme: OsechiTheme): PaletteRegistry {
  const colors: unknown = theme.colors;
  return parsePalettes(isRecord(colors) ? colors : {});
}

export function warnOnceAboutRefused(colors: object, name: string): void {
  const warned = warnedNames.get(colors) ?? new Set<string>();
  if (warned.has(name)) return;
  warnedNames.set(colors, warned.add(name));
  warnInTheBrowserDuringDevelopment(
    () =>
      `theme.colors.${name} is neither a list of ten or more colours nor a virtual colour named after it over two other palettes that do not lead back to it, or its name is no palette name. The theme writes no palette for it.`,
  );
}

export function primaryPaletteOf(
  primaryColor: unknown,
  isPaletteName: (name: string) => boolean,
): string | undefined {
  return typeof primaryColor === "string" &&
    isPaletteName(primaryColor) &&
    primaryColor !== primaryName
    ? primaryColor
    : undefined;
}

function givenPalettesOf(theme: OsechiTheme): (name: string) => ThemePalette | undefined {
  const palettes = themePalettesOf(theme);
  const primary = primaryPaletteOf(
    theme.primaryColor,
    (name) => isPalette(name) || palettes.has(name),
  );
  return (name) => palettes.get(name === primaryName ? (primary ?? name) : name);
}

export function isMonochromeIn(
  scheme: "light" | "dark",
  name: string,
  theme: OsechiTheme,
): boolean {
  const palettes = themePalettesOf(theme);
  const named = name === primaryName ? theme.primaryColor : name;
  const palette = typeof named === "string" ? palettes.get(named) : undefined;
  const drawn = palette?.kind === "virtual" ? palette[scheme] : named;
  if (drawn === primaryName && name !== primaryName && theme.primaryColor !== name) {
    return isMonochromeIn(scheme, primaryName, theme);
  }
  return drawn === monochromePalette && !palettes.has(monochromePalette);
}

export function shadeCountsOf(theme: OsechiTheme): ShadeCountOf {
  const givenPalette = givenPalettesOf(theme);
  return (name) => {
    const palette = givenPalette(name);
    if (palette === undefined) return shadesOfTheLibrary(name);
    return palette.kind === "shades" ? palette.shades.length : shadeNumbers.length;
  };
}

export function hasShadesPerScheme(theme: OsechiTheme, name: string): boolean {
  const givenPalette = givenPalettesOf(theme);
  const palette = givenPalette(name);
  if (palette?.kind !== "virtual") return palette === undefined;
  return [palette.light, palette.dark].every((each) => givenPalette(each)?.kind !== "shades");
}

export function isPaletteOf(theme: OsechiTheme): (name: string) => boolean {
  const palettes = themePalettesOf(theme);
  return (name) => isPalette(name) || palettes.has(name);
}
