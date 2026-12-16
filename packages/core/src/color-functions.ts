import {
  blackAndWhite,
  blackOrWhiteText,
  contrastLuminance,
  defaultGradient,
  gradientStopsOf,
  isPalette,
  isPrimaryShade,
  paletteToken,
  perScheme,
  primaryName,
  type PrimaryShade,
  shadeNumbers,
  shadePairOf,
} from "#/src/color-table.ts";
import { contrastingText } from "#/src/color-rules.ts";
import type { OsechiColorScheme } from "#/src/color-schemes.ts";
import type { OsechiGradient } from "#/src/colors.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { isPaletteOf, type OsechiColorsTuple, themePalettesOf } from "#/src/theme-palettes.ts";

export type OsechiRgba = { r: number; g: number; b: number; a: number };

const black: OsechiRgba = { r: 0, g: 0, b: 0, a: 1 };
const hexColor = /^#?([0-9A-F]{3,4}|[0-9A-F]{6}|[0-9A-F]{8})$/i;
const hslCommas =
  /^hsla?\(\s*([-+]?(?:\d*\.)?\d+)(?:deg)?\s*,\s*((?:\d*\.)?\d+%)\s*,\s*((?:\d*\.)?\d+%)\s*(?:,\s*((?:\d*\.)?\d+%?)\s*)?\)$/i;
const hslSpaces =
  /^hsla?\(\s*([-+]?(?:\d*\.)?\d+)(?:deg)?\s+((?:\d*\.)?\d+%)\s+((?:\d*\.)?\d+%)\s*(?:\/\s*((?:\d*\.)?\d+%?)\s*)?\)$/i;
const defaultPrimaryShade = 6;

function hexToRgba(color: string): OsechiRgba {
  const digits = color.replace("#", "");
  const full =
    digits.length === 3 || digits.length === 4
      ? digits
          .split("")
          .map((digit) => digit + digit)
          .join("")
      : digits;
  if (full.length === 8) {
    return {
      r: Number.parseInt(full.slice(0, 2), 16),
      g: Number.parseInt(full.slice(2, 4), 16),
      b: Number.parseInt(full.slice(4, 6), 16),
      a: Number.parseInt(full.slice(6, 8), 16) / 255,
    };
  }
  const parsed = Number.parseInt(full, 16);
  return { r: (parsed >> 16) & 255, g: (parsed >> 8) & 255, b: parsed & 255, a: 1 };
}

const channel = String.raw`([-+]?(?:\d*\.)?\d+%?)`;
const rgbColor = new RegExp(
  String.raw`^rgba?\(\s*${channel}(?:\s*,\s*|\s+)${channel}(?:\s*,\s*|\s+)${channel}(?:(?:\s*[,/]\s*|\s+)${channel})?\s*\)$`,
  "i",
);

function between(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function rgbToRgba(color: string): OsechiRgba {
  const matches = rgbColor.exec(color);
  if (matches === null) return black;
  const [, ...tokens] = matches;
  const [r, g, b, a] = tokens.map((token, index) =>
    token?.endsWith("%")
      ? (Number.parseFloat(token) / 100) * (index === 3 ? 1 : 255)
      : Number(token),
  );
  return {
    r: between(r ?? 0, 0, 255),
    g: between(g ?? 0, 0, 255),
    b: between(b ?? 0, 0, 255),
    a: a === undefined || Number.isNaN(a) ? 1 : between(a, 0, 1),
  };
}

function hslToRgba(color: string): OsechiRgba {
  const matches = hslCommas.exec(color) ?? hslSpaces.exec(color);
  if (matches === null) return black;
  const [, hue = "", saturation = "", lightness = "", alpha] = matches;
  const h = ((Number.parseFloat(hue) % 360) + 360) % 360;
  const s = between(Number.parseFloat(saturation) / 100, 0, 1);
  const l = between(Number.parseFloat(lightness) / 100, 0, 1);
  const a =
    alpha === undefined || alpha === ""
      ? 1
      : Number.parseFloat(alpha) / (alpha.endsWith("%") ? 100 : 1);
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const sector = h / 60;
  const x = chroma * (1 - Math.abs((sector % 2) - 1));
  const m = l - chroma / 2;
  const [r, g, b] = [
    [chroma, x, 0],
    [x, chroma, 0],
    [0, chroma, x],
    [0, x, chroma],
    [x, 0, chroma],
    [chroma, 0, x],
  ][Math.min(Math.floor(sector), 5)] ?? [0, 0, 0];
  return {
    r: between(Math.round(((r ?? 0) + m) * 255), 0, 255),
    g: between(Math.round(((g ?? 0) + m) * 255), 0, 255),
    b: between(Math.round(((b ?? 0) + m) * 255), 0, 255),
    a: between(a, 0, 1),
  };
}

/** Reads a hex colour of 3, 4, 6 or 8 digits, an `rgb()` or `rgba()` colour with commas or spaces and a slash before the alpha, and an `hsl()` or `hsla()` colour with commas or with spaces and a slash. Channels are held between 0 and 255 and the alpha between 0 and 1. Anything else, an `rgb()` with a missing channel included, reads as opaque black. */
export function toRgba(color: string): OsechiRgba {
  const trimmed = color.trim();
  if (hexColor.test(trimmed)) return hexToRgba(trimmed);
  if (trimmed.startsWith("rgb")) return rgbToRgba(trimmed);
  if (trimmed.startsWith("hsl")) return hslToRgba(trimmed);
  return black;
}

/** The colour with the given opacity from 0 to 1. A `var()` colour mixes with transparent, an `oklch()` colour gets its alpha written, and an opacity outside 0 to 1 or a colour that is no string gives opaque black. */
export function rgba(color: string, opacity: number): string {
  if (typeof color !== "string" || opacity > 1 || opacity < 0) return "rgba(0, 0, 0, 1)";
  if (color.startsWith("var(")) {
    return `color-mix(in srgb, ${color}, transparent ${(1 - opacity) * 100}%)`;
  }
  if (color.startsWith("oklch")) {
    return color.includes("/")
      ? color.replace(/\/\s*[\d.]+%?\s*\)/, `/ ${opacity})`)
      : color.replace(")", ` / ${opacity})`);
  }
  const { r, g, b } = toRgba(color);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export const alpha = rgba;

/** Mixes the colour with black by `amount` from 0 to 1, keeping its alpha. */
export function darken(color: string, amount: number): string {
  if (color.startsWith("var(")) {
    return `color-mix(in srgb, ${color}, black ${amount * 100}%)`;
  }
  const { r, g, b, a } = toRgba(color);
  const dark = (channel: number) => Math.round(channel * (1 - amount));
  return `rgba(${dark(r)}, ${dark(g)}, ${dark(b)}, ${a})`;
}

/** Mixes the colour with white by `amount` from 0 to 1, keeping its alpha. */
export function lighten(color: string, amount: number): string {
  if (color.startsWith("var(")) {
    return `color-mix(in srgb, ${color}, white ${amount * 100}%)`;
  }
  const { r, g, b, a } = toRgba(color);
  const light = (channel: number) => Math.round(channel + (255 - channel) * amount);
  return `rgba(${light(r)}, ${light(g)}, ${light(b)}, ${a})`;
}

function linear(channel: number): number {
  return channel <= 0.039_28 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

/** The relative luminance from 0 to 1 of a colour that `toRgba` reads, and the lightness of an `oklch()` colour as a fraction. */
export function luminance(color: string): number {
  if (color.startsWith("oklch(")) {
    const matches = /^oklch\(\s*([-+]?(?:\d*\.)?\d+)(%?)/i.exec(color);
    if (matches === null) return 0;
    const lightness = Number.parseFloat(matches[1] ?? "0");
    return between(matches[2] === "%" ? lightness / 100 : lightness, 0, 1);
  }
  const { r, g, b } = toRgba(color);
  return 0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255);
}

/** Whether the colour's luminance is above the threshold: the WCAG crossover, about 0.179, where black and white text meet a colour at the same contrast, unless given. A `var()` colour is never light. */
export function isLightColor(color: string, luminanceThreshold = contrastLuminance): boolean {
  return !color.startsWith("var(") && luminance(color) > luminanceThreshold;
}

/** A list of 10 shades: the given list as it is, or the one colour 10 times. */
export function colorsTuple<const Shades extends readonly string[]>(input: Shades): Shades;
export function colorsTuple(input: string): OsechiColorsTuple;
export function colorsTuple(input: string | readonly string[]): readonly string[] {
  return typeof input === "string" ? shadeNumbers.map(() => input) : input;
}

/** The shade a theme's `primaryShade` gives for a scheme, `dark` for the dark scheme and the light shade for every other, 6 when the theme gives none. */
export function getPrimaryShade(theme: OsechiTheme, colorScheme: OsechiColorScheme): PrimaryShade {
  const pair = shadePairOf(theme.primaryShade);
  if (pair === undefined) return defaultPrimaryShade;
  return colorScheme === "dark" ? pair.dark : pair.light;
}

export type OsechiThemeColor = {
  /** The palette's name, or the colour as given when it names no palette. */
  color: string;
  /** A theme palette's shade as the theme gives it, a library palette's token in `var()`, or the colour as given. */
  value: string;
  /** The shade given after the palette's name. */
  shade: PrimaryShade | undefined;
  /** The custom property that holds the colour, for a palette, `white` and `black`. */
  variable: `--${string}` | undefined;
  isThemeColor: boolean;
  /** Whether `isLightColor` calls `value` light at the theme's `luminanceThreshold`: never for a value in `var()`. */
  isLight: boolean;
};

type ThemeColorInput = {
  color: unknown;
  theme: OsechiTheme;
  /** The scheme whose `primaryShade` a palette given without a shade takes: light unless given. */
  colorScheme?: OsechiColorScheme;
};

function luminanceThresholdOf(theme: OsechiTheme): number {
  const given = theme.luminanceThreshold;
  return typeof given === "number" && Number.isFinite(given) ? given : contrastLuminance;
}

function shadeOf(text: string | undefined): PrimaryShade | undefined {
  const shade = text === undefined || text === "" ? Number.NaN : Number(text);
  return isPrimaryShade(shade) ? shade : undefined;
}

/** Reads a colour as the library does: `white` and `black`, a palette of the library or of the theme's `colors` with or without a shade after a dot, and any other colour as it is. Throws when the colour is no string. */
export function parseThemeColor({ color, theme, colorScheme }: ThemeColorInput): OsechiThemeColor {
  if (typeof color !== "string") {
    throw new TypeError(
      `parseThemeColor reads a colour written as a string, not a ${typeof color}.`,
    );
  }
  const threshold = luminanceThresholdOf(theme);
  if (color === "white" || color === "black") {
    const given = theme[color];
    const value = typeof given === "string" ? given : blackAndWhite[color].value;
    return {
      color,
      value,
      shade: undefined,
      isThemeColor: false,
      isLight: isLightColor(value, threshold),
      variable: blackAndWhite[color].token,
    };
  }
  const [name = "", shadeText, ...rest] = color.split(".");
  const shade = shadeOf(shadeText);
  const palette = themePalettesOf(theme).get(name);
  if (
    rest.length === 0 &&
    (isPalette(name) || palette !== undefined) &&
    (shadeText === undefined || shade !== undefined)
  ) {
    const at = shade ?? getPrimaryShade(theme, colorScheme ?? "light");
    const variable = paletteToken(name, `${at}`);
    const value = palette?.kind === "shades" ? palette.shades[at] : `var(${variable})`;
    return {
      color: name,
      value,
      shade,
      isThemeColor: true,
      isLight: isLightColor(value, threshold),
      variable,
    };
  }
  return {
    color,
    value: color,
    shade: undefined,
    isThemeColor: false,
    isLight: isLightColor(color, threshold),
    variable: undefined,
  };
}

function primaryOf(theme: OsechiTheme): string {
  return theme.primaryColor ?? primaryName;
}

const whiteText = blackOrWhiteText("white");
const blackText = blackOrWhiteText("black");

/** The text a filled component paints on a colour. With `autoContrast` off, given or the theme's, it is the white token. Otherwise a colour the function reads takes the black token when it is light and the white token when it is not; a palette given without a shade, under no `primaryShade`, takes its own text, its `contrast` token; and a colour held in a token takes the CSS that picks black or white in the browser, as the component does. A component paints the text on a shade or a CSS colour pure black or white, so for a colour this function reads, the two differ while the theme gives `white` or `black`. */
export function getContrastColor({
  color,
  theme,
  autoContrast,
  colorScheme,
}: ThemeColorInput & { autoContrast?: boolean | null }): string {
  const auto = typeof autoContrast === "boolean" ? autoContrast : theme.autoContrast !== false;
  if (!auto) return whiteText;
  const parsed = parseThemeColor({
    color: typeof color === "string" && color !== "" ? color : primaryOf(theme),
    theme,
    colorScheme,
  });
  if (!parsed.value.startsWith("var(")) return parsed.isLight ? blackText : whiteText;
  if (
    parsed.isThemeColor &&
    parsed.shade === undefined &&
    shadePairOf(theme.primaryShade) === undefined
  ) {
    return `var(${paletteToken(parsed.color, "contrast")})`;
  }
  return contrastingText(parsed.value);
}

/** The text on a virtual colour in the scheme: the contrast of the palette it takes there, whatever the theme's `autoContrast`. */
export function getVirtualColorContrast(
  value: { readonly light: string; readonly dark: string },
  theme: OsechiTheme,
  colorScheme: Exclude<OsechiColorScheme, "auto">,
): string {
  return getContrastColor({
    color: colorScheme === "dark" ? value.dark : value.light,
    theme,
    colorScheme,
    autoContrast: true,
  });
}

/** The CSS value of a colour as a filled component paints it: a palette given without a shade at the theme's `primaryShade` in each scheme, a palette's shade, `white` and `black` as their tokens, the colour as given otherwise, and the theme's primary colour for none. */
export function getThemeColor(color: string | null | undefined, theme: OsechiTheme): string {
  const given = color === undefined || color === null || color === "" ? primaryOf(theme) : color;
  if (given === "white" || given === "black") return blackOrWhiteText(given);
  const parsed = parseThemeColor({ color: given, theme });
  if (parsed.variable === undefined) return given;
  if (parsed.shade !== undefined) return `var(${parsed.variable})`;
  const [light, dark] = (["light", "dark"] as const).map(
    (scheme) => `var(${paletteToken(parsed.color, `${getPrimaryShade(theme, scheme)}`)})`,
  );
  return perScheme(light, dark);
}

/** The text a filled component given no `color` paints in the scheme. */
export function getPrimaryContrastColor(
  theme: OsechiTheme,
  colorScheme: Exclude<OsechiColorScheme, "auto">,
): string {
  return getContrastColor({ color: primaryOf(theme), theme, colorScheme });
}

/** The gradient the `gradient` variant paints for the given gradient: its colours and angle over the theme's `defaultGradient` over the library's, from `#228be6` to `#15aabf` at 45 degrees, with its stops at 0% and 100%. A colour that is not one `color` takes falls back as one not given does. */
export function getGradient(gradient: OsechiGradient | undefined, theme: OsechiTheme): string {
  const isPaletteName = isPaletteOf(theme);
  const { from, to, deg } = {
    ...defaultGradient,
    ...gradientStopsOf(theme.defaultGradient, isPaletteName),
    ...gradientStopsOf(gradient, isPaletteName),
  };
  return `linear-gradient(${deg}, ${from} 0%, ${to} 100%)`;
}
