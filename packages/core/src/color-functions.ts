import {
  hoverOf,
  type AnyShade,
  blackAndWhite,
  blackOrWhiteText,
  contrastLuminance,
  contrastShade,
  defaultGradient,
  gradientProperties,
  isTextColour,
  luminanceWeights,
  mutedToken,
  paletteToken,
  parseColor,
  perScheme,
  primaryName,
  type PrimaryShade,
  shadeNumbers,
  shadePairOf,
  solidShade,
  type TextColour,
  textColours,
} from "#/src/color-table.ts";
import { isRecord } from "#/src/box-mod.ts";
import { contrastingText } from "#/src/color-rules.ts";
import type { OsechiColorScheme } from "#/src/color-schemes.ts";
import type { OsechiGradient } from "#/src/colors.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { isWritableValue } from "#/src/css-syntax.ts";
import {
  isMonochromeIn,
  isPaletteOf,
  shadeCountsOf,
  type OsechiColorsTuple,
  primaryPaletteOf,
  type ThemePalette,
  paletteBehind,
  themePalettesOf,
} from "#/src/theme-palettes.ts";

/** @public */
export type OsechiRgba = { r: number; g: number; b: number; a: number };

const black: OsechiRgba = { r: 0, g: 0, b: 0, a: 1 };
const hexBody = "([0-9A-F]{3,4}|[0-9A-F]{6}|[0-9A-F]{8})";
const hexColor = new RegExp(`^#?${hexBody}$`, "i");
const hexWithoutHash = new RegExp(`^${hexBody}$`, "i");
const unsignedPattern = String.raw`(?:\d*\.)?\d+`;
const numberPattern = `[-+]?${unsignedPattern}`;
const channelPattern = `(${numberPattern}%?)`;
const rgbColor = new RegExp(
  String.raw`^rgba?\(\s*${channelPattern}(?:\s*,\s*|\s+)${channelPattern}(?:\s*,\s*|\s+)${channelPattern}(?:(?:\s*[,/]\s*|\s+)${channelPattern})?\s*\)$`,
  "i",
);
const percentagePattern = `(${unsignedPattern}%)`;

function hslPattern(separator: string, beforeAlpha: string): RegExp {
  return new RegExp(
    String.raw`^hsla?\(\s*(${numberPattern})(?:deg)?${separator}${percentagePattern}${separator}${percentagePattern}\s*(?:${beforeAlpha}\s*(${unsignedPattern}%?)\s*)?\)$`,
    "i",
  );
}

const hslCommas = hslPattern(String.raw`\s*,\s*`, ",");
const hslSpaces = hslPattern(String.raw`\s+`, "/");
const varFunction = /^var\(/i;
const oklchFunction = /^oklch\(/i;
const roundedFunction = /^(?:hsla?|oklch)\(/i;
const cssNumber = String.raw`${numberPattern}(?:e[-+]?\d+)?`;
const oklchColor = new RegExp(
  String.raw`^oklch\(\s*(${cssNumber}%?|none)\s+(${cssNumber}%?|none)\s+(${cssNumber}(?:deg|grad|rad|turn)?|none)\s*(?:/\s*(${cssNumber}%?|none)\s*)?\)$`,
  "i",
);
export const defaultPrimaryShade = 6;

function hexToRgba(color: string): OsechiRgba {
  const digits = color.replace("#", "");
  const pairs = digits.length < 6 ? digits.replace(/./g, "$&$&") : digits;
  const read = Number.parseInt(pairs.padEnd(8, "f"), 16);
  return {
    r: (read >> 24) & 255,
    g: (read >> 16) & 255,
    b: (read >> 8) & 255,
    a: (read & 255) / 255,
  };
}

function between(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function clampedChannel(written: string, whole: number): number {
  const read = Number.parseFloat(written);
  return between(written.endsWith("%") ? (read / 100) * whole : read, 0, whole);
}

function rgbToRgba(color: string): OsechiRgba | undefined {
  const matches = rgbColor.exec(color);
  if (matches === null) return undefined;
  const [, r = "", g = "", b = "", a = "1"] = matches;
  return {
    r: clampedChannel(r, 255),
    g: clampedChannel(g, 255),
    b: clampedChannel(b, 255),
    a: clampedChannel(a, 1),
  };
}

function hslToRgba(color: string): OsechiRgba | undefined {
  const matches = hslCommas.exec(color) ?? hslSpaces.exec(color);
  if (matches === null) return undefined;
  const [, hue = "", saturation = "", lightness = "", alpha = "1"] = matches;
  const sector = (((Number.parseFloat(hue) % 360) + 360) % 360) / 60;
  const l = clampedChannel(lightness, 1);
  const chroma = (1 - Math.abs(2 * l - 1)) * clampedChannel(saturation, 1);
  const x = chroma * (1 - Math.abs((sector % 2) - 1));
  const m = l - chroma / 2;
  const wheel = [chroma, x, 0, 0, x, chroma];
  const channelAt = (turn: number) =>
    between(((wheel[(Math.floor(sector) + turn) % 6] ?? 0) + m) * 255, 0, 255);
  return { r: channelAt(0), g: channelAt(4), b: channelAt(2), a: clampedChannel(alpha, 1) };
}

const degreesPerUnit = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 } as const;

function degreesOf(hue: string): number {
  const written = hue.toLowerCase();
  const unit = (["grad", "rad", "turn"] as const).find((name) => written.endsWith(name)) ?? "deg";
  return Number.parseFloat(written) * degreesPerUnit[unit];
}

function encodedChannel(light: number): number {
  const held = between(light, 0, 1);
  return 255 * (held <= 0.003_130_8 ? 12.92 * held : 1.055 * held ** (1 / 2.4) - 0.055);
}

function oklchToRgba(color: string): OsechiRgba | undefined {
  const matches = oklchColor.exec(color);
  if (matches === null) return undefined;
  const [lightness = "", chroma = "", hue = "", alpha = "1"] = matches
    .slice(1)
    .map((written: string | undefined) => (written?.toLowerCase() === "none" ? "0" : written));
  const l = clampedChannel(lightness, 1);
  const c = Math.max(0, Number.parseFloat(chroma) * (chroma.endsWith("%") ? 0.004 : 1));
  const h = (degreesOf(hue) * Math.PI) / 180;
  const [redGreen, blueYellow] = [c * Math.cos(h), c * Math.sin(h)];
  const long = (l + 0.396_337_777_4 * redGreen + 0.215_803_757_3 * blueYellow) ** 3;
  const medium = (l - 0.105_561_345_8 * redGreen - 0.063_854_172_8 * blueYellow) ** 3;
  const short = (l - 0.089_484_177_5 * redGreen - 1.291_485_548 * blueYellow) ** 3;
  const channels = [
    4.076_741_662_1 * long - 3.307_711_591_3 * medium + 0.230_969_929_2 * short,
    -1.268_438_004_6 * long + 2.609_757_401_1 * medium - 0.341_319_396_5 * short,
    -0.004_196_086_3 * long - 0.703_418_614_7 * medium + 1.707_614_701 * short,
  ];
  if (!channels.every(Number.isFinite)) return undefined;
  const [r = 0, g = 0, b = 0] = channels.map(encodedChannel);
  return { r, g, b, a: clampedChannel(alpha, 1) };
}

/**
 * Reads, with the spaces around it trimmed and a function's name in any case, a hex colour of 3, 4, 6 or 8 digits, an `rgb()` or `rgba()` colour with commas or spaces and a slash before the alpha, an `hsl()` or `hsla()` colour with commas or with spaces and a slash, whose saturation and lightness are held between 0% and 100% before it is converted, and an `oklch()` colour of numbers, percentages, angles and `none`. Channels are held between 0 and 255, those of an `hsl()` or `oklch()` colour rounded to whole numbers, and the alpha between 0 and 1. Anything else, an `rgb()` with a missing channel included, reads as opaque black.
 * @public
 */
export function toRgba(color: string): OsechiRgba {
  const read = readRgba(color) ?? black;
  if (!roundedFunction.test(color.trim())) return read;
  return { r: Math.round(read.r), g: Math.round(read.g), b: Math.round(read.b), a: read.a };
}

function readRgba(color: string): OsechiRgba | undefined {
  const trimmed = color.trim();
  if (hexColor.test(trimmed)) return hexToRgba(trimmed);
  return oklchToRgba(trimmed) ?? hslToRgba(trimmed) ?? rgbToRgba(trimmed);
}

const commentOrPunctuation = /\/\*.*?\*\/|[()/]/gs;

function endOfChannels(colour: string): number {
  let depth = 0;
  for (const { 0: found, index } of colour.matchAll(commentOrPunctuation)) {
    if (found === "(") depth += 1;
    if (found === ")") depth -= 1;
    if (depth === 0 || (depth === 1 && found === "/")) return index;
  }
  return colour.length;
}

function numberOf(given: unknown): number {
  const isWritten = typeof given === "string" && given.trim() !== "";
  return typeof given === "number" || isWritten ? Number(given) : Number.NaN;
}

/**
 * The colour with the given opacity from 0 to 1. A `var()` colour mixes with transparent, an `oklch()` colour gets its alpha written in place of its own, and an opacity that is no number from 0 to 1 or a colour that is no string gives opaque black.
 * @public
 */
export function rgba(color: string, opacity: number): string {
  const share = numberOf(opacity);
  if (typeof color !== "string" || !(share >= 0 && share <= 1)) return "rgba(0, 0, 0, 1)";
  const written = color.trim();
  if (varFunction.test(written)) {
    return `color-mix(in srgb, ${written}, transparent ${(1 - share) * 100}%)`;
  }
  if (oklchFunction.test(written)) {
    return `${written.slice(0, endOfChannels(written)).trimEnd()} / ${share})`;
  }
  const { r, g, b } = toRgba(written);
  return `rgba(${r}, ${g}, ${b}, ${share})`;
}

/** @public */
export const alpha = rgba;

const mixes = {
  black: (channel: number, amount: number) => channel * (1 - amount),
  white: (channel: number, amount: number) => channel + (255 - channel) * amount,
} as const;

function mixedWith(toward: keyof typeof mixes, color: string, given: number): string {
  const read = numberOf(given);
  const amount = Number.isFinite(read) ? read : 0;
  const written = color.trim();
  if (varFunction.test(written)) {
    return `color-mix(in srgb, ${written}, ${toward} ${between(amount, 0, 1) * 100}%)`;
  }
  const { r, g, b, a } = toRgba(written);
  const mixed = (channel: number) => between(Math.round(mixes[toward](channel, amount)), 0, 255);
  return `rgba(${mixed(r)}, ${mixed(g)}, ${mixed(b)}, ${a})`;
}

/**
 * Mixes the colour with black by `amount` from 0 to 1. A `var()` colour is mixed by the browser. An amount that is no finite number counts as 0, and no channel or percentage leaves its range. Any other colour keeps its alpha, and one that `toRgba` cannot read counts as opaque black.
 * @public
 */
export function darken(color: string, amount: number): string {
  return mixedWith("black", color, amount);
}

/**
 * Mixes the colour with white by `amount` from 0 to 1. A `var()` colour is mixed by the browser. An amount that is no finite number counts as 0, and no channel or percentage leaves its range. Any other colour keeps its alpha, and one that `toRgba` cannot read counts as opaque black.
 * @public
 */
export function lighten(color: string, amount: number): string {
  return mixedWith("white", color, amount);
}

function linear(channel: number): number {
  return channel <= 0.039_28 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

/**
 * The relative luminance from 0 to 1 of a colour that `toRgba` reads, from the channels of an `hsl()` or `oklch()` colour before `toRgba` rounds them.
 * @public
 */
export function luminance(color: string): number {
  return luminanceOf(readRgba(color) ?? black);
}

function luminanceOf({ r, g, b }: OsechiRgba): number {
  return (
    luminanceWeights.r * linear(r / 255) +
    luminanceWeights.g * linear(g / 255) +
    luminanceWeights.b * linear(b / 255)
  );
}

/**
 * Whether the colour's luminance is above the threshold: the WCAG crossover, about 0.179, where black and white text meet a colour at the same contrast, unless given. A `var()` colour is never light.
 * @public
 */
export function isLightColor(color: string, luminanceThreshold = contrastLuminance): boolean {
  return !varFunction.test(color.trim()) && luminance(color) > luminanceThreshold;
}

/**
 * The given list as it is, or the one colour once for each of the 10 shades.
 * @public
 */
export function colorsTuple<const Shades extends readonly string[]>(input: Shades): Shades;
export function colorsTuple(input: string): OsechiColorsTuple;
export function colorsTuple(input: string | readonly string[]): readonly string[];
export function colorsTuple(input: string | readonly string[]): readonly string[] {
  return typeof input === "string" ? shadeNumbers.map(() => input) : input;
}

/**
 * The shade a theme's `primaryShade` gives for a scheme, `dark` for the dark scheme and the light shade for every other, 6 when the theme gives none.
 * @public
 */
export function getPrimaryShade(theme: OsechiTheme, colorScheme: OsechiColorScheme): PrimaryShade {
  const pair = shadePairOf(theme.primaryShade);
  if (pair === undefined) return defaultPrimaryShade;
  return colorScheme === "dark" ? pair.dark : pair.light;
}

/** @public */
export type OsechiThemeColor = {
  /** The palette's name, the colour as given, or the theme's primary colour for text that names no colour. */
  color: string;
  /** A theme palette's shade as the theme gives it, a library or virtual palette's token in `var()`, the `contrast` token in `var()` for a palette given with `contrast` after its name, the theme's `white` or `black`, the scheme's of the two for `bright`, the muted token in `var()` for `dimmed`, or the colour as given. */
  value: string;
  /** The shade given after the palette's name. */
  shade: number | typeof contrastShade | undefined;
  /** The custom property that holds the colour, for a palette, `white`, `black`, `dimmed` and, in the given scheme, `bright`. */
  variable: `--${string}` | undefined;
  isThemeColor: boolean;
  /** Whether `isLightColor` calls `value` light at the theme's `luminanceThreshold`: never for a value in `var()`. */
  isLight: boolean;
};

type ThemeColorInput = {
  color: unknown;
  theme: OsechiTheme;
  /** The scheme whose `primaryShade` a palette given without a shade takes: light unless given. The library's `monochrome` takes shade 6 in both. */
  colorScheme?: OsechiColorScheme;
};

type ThemeColor =
  | {
      readonly kind: "palette";
      readonly palette: string;
      readonly entry: ThemePalette | undefined;
      readonly shade: AnyShade | undefined;
    }
  | { readonly kind: "black or white"; readonly name: keyof typeof blackAndWhite }
  | { readonly kind: "text colour"; readonly name: TextColour }
  | { readonly kind: "literal"; readonly value: string };

export function givenLuminanceThreshold(theme: OsechiTheme): number | undefined {
  const given = theme.luminanceThreshold;
  return typeof given === "number" && Number.isFinite(given) ? given : undefined;
}

function luminanceThresholdOf(theme: OsechiTheme): number {
  return givenLuminanceThreshold(theme) ?? contrastLuminance;
}

function themeColorOf(color: unknown, theme: OsechiTheme): ThemeColor {
  const palettes = themePalettesOf(theme);
  if (isTextColour(color) && !palettes.has(color)) return { kind: "text colour", name: color };
  const isPaletteName = isPaletteOf(theme);
  const primary = primaryPaletteOf(theme.primaryColor, isPaletteName) ?? primaryName;
  const parsed = parseColor(color, shadeCountsOf(theme)) ?? { kind: "palette", palette: primary };
  switch (parsed.kind) {
    case "colour":
      return { kind: "literal", value: parsed.value };
    case "black or white":
      return { kind: "black or white", name: parsed.name };
    case "palette":
    case "shade":
      return {
        kind: "palette",
        palette: parsed.palette,
        entry: palettes.get(parsed.palette),
        shade: parsed.kind === "shade" ? parsed.shade : undefined,
      };
  }
}

type PaletteColor = Extract<ThemeColor, { kind: "palette" }>;

function shadeAt(
  color: PaletteColor,
  theme: OsechiTheme,
  colorScheme: OsechiColorScheme,
): AnyShade {
  if (color.shade !== undefined) return color.shade;
  const scheme = colorScheme === "dark" ? "dark" : "light";
  return isMonochromeIn(scheme, color.palette, theme)
    ? solidShade
    : `${getPrimaryShade(theme, colorScheme)}`;
}

function paletteValueOf(color: Pick<PaletteColor, "palette" | "entry">, shade: AnyShade): string {
  const literal = color.entry?.kind === "shades" ? color.entry.shades[Number(shade)] : undefined;
  return literal ?? `var(${paletteToken(color.palette, shade)})`;
}

export function givenBlackOrWhite(
  name: keyof typeof blackAndWhite,
  theme: OsechiTheme,
): string | undefined {
  const given = theme[name];
  return isWritableValue(given) ? given : undefined;
}

function blackOrWhiteOf(name: keyof typeof blackAndWhite, theme: OsechiTheme): string {
  return givenBlackOrWhite(name, theme) ?? blackAndWhite[name].value;
}

function shadeNumberOf(shade: AnyShade | undefined): OsechiThemeColor["shade"] {
  return shade === undefined || shade === contrastShade ? shade : Number(shade);
}

function describedIn(
  theme: OsechiTheme,
  read: ThemeColor,
  colorScheme: OsechiColorScheme,
): Pick<OsechiThemeColor, "color" | "value" | "variable"> & Partial<OsechiThemeColor> {
  switch (read.kind) {
    case "literal":
      return { color: read.value, value: read.value, variable: undefined };
    case "black or white":
      return {
        color: read.name,
        value: blackOrWhiteOf(read.name, theme),
        variable: blackAndWhite[read.name].token,
      };
    case "text colour": {
      if (read.name === "dimmed") {
        return { color: read.name, value: textColours.dimmed, variable: mutedToken };
      }
      const name = colorScheme === "dark" ? "white" : "black";
      return {
        ...describedIn(theme, { kind: "black or white", name }, colorScheme),
        color: read.name,
      };
    }
    case "palette": {
      const shade = shadeAt(read, theme, colorScheme);
      return {
        color: read.palette,
        value: paletteValueOf(read, shade),
        variable: paletteToken(read.palette, shade),
        shade: shadeNumberOf(read.shade),
        isThemeColor: true,
      };
    }
  }
}

/**
 * Reads a colour as a component given it as `color` does, and `dimmed` and `bright`, where the theme gives no palette of that name, as the style props do: `white` and `black` as the theme's, a palette of the library or of the theme's `colors` with or without a shade after a dot, `contrast` among them, a CSS colour as it is, and any other text as the theme's primary colour. Throws when the colour is no string.
 * @public
 */
export function parseThemeColor({ color, theme, colorScheme }: ThemeColorInput): OsechiThemeColor {
  if (typeof color !== "string") {
    throw new TypeError(
      `parseThemeColor reads a colour written as a string, not a ${typeof color}.`,
    );
  }
  const described = describedIn(theme, themeColorOf(color, theme), colorScheme ?? "light");
  return {
    shade: undefined,
    isThemeColor: false,
    ...described,
    isLight: isLightColor(described.value, luminanceThresholdOf(theme)),
  };
}

const whiteText = blackOrWhiteText("white");
const blackText = blackOrWhiteText("black");

function textOn(value: string, theme: OsechiTheme): string {
  const written = value.trim();
  const isLeftToTheBrowser = hexWithoutHash.test(written) || oklchFunction.test(written);
  const read = isLeftToTheBrowser ? undefined : readRgba(written);
  if (read === undefined) return contrastingText(value);
  return luminanceOf(read) > luminanceThresholdOf(theme) ? blackText : whiteText;
}

function textOnShade(
  name: string,
  shade: AnyShade,
  theme: OsechiTheme,
  colorScheme: OsechiColorScheme | undefined,
): string {
  const palettes = themePalettesOf(theme);
  const textIn = (scheme: "light" | "dark") => {
    const palette = paletteBehind(name, scheme, theme);
    return textOn(paletteValueOf({ palette, entry: palettes.get(palette) }, shade), theme);
  };
  return colorScheme === "light" || colorScheme === "dark"
    ? textIn(colorScheme)
    : perScheme(textIn("light"), textIn("dark"));
}

type ContrastColorInput = Omit<ThemeColorInput, "colorScheme"> & {
  autoContrast?: boolean | null;
  /** The scheme whose palette one shade of a virtual colour takes: each in its own scheme unless `light` or `dark` is given. Every other colour has one text for both. */
  colorScheme?: OsechiColorScheme;
};

/**
 * The text on a colour, read as `parseThemeColor` reads it. With `autoContrast` off, given or the theme's, it is the white token. Otherwise a palette given without a shade takes its own `contrast` token in every scheme, the token a filled component of that palette reads, which the provider writes at the theme's `primaryShade`, or at shade 6 for the library's `monochrome`; a hex, `rgb()` or `hsl()` colour, a theme palette's shade among them, takes the black token when its luminance is above the theme's `luminanceThreshold` and the white token when it is not; and any other colour, an `oklch()` one and one held in a token included, takes the CSS that picks black or white for it in the browser. A virtual colour's shade takes the text of the palette behind it, in `colorScheme` when that is `light` or `dark`, and in each scheme otherwise.
 * @public
 */
export function getContrastColor({
  color,
  theme,
  autoContrast,
  colorScheme,
}: ContrastColorInput): string {
  const auto = typeof autoContrast === "boolean" ? autoContrast : theme.autoContrast !== false;
  if (!auto) return whiteText;
  const read = themeColorOf(color, theme);
  switch (read.kind) {
    case "literal":
      return textOn(read.value, theme);
    case "black or white":
      return textOn(blackOrWhiteOf(read.name, theme), theme);
    case "text colour":
      return contrastingText(textColours[read.name]);
    default:
      return read.shade === undefined
        ? `var(${paletteToken(read.palette, contrastShade)})`
        : textOnShade(read.palette, read.shade, theme, colorScheme);
  }
}

/**
 * `getContrastColor` of the palette a virtual colour takes in the scheme, with `autoContrast` on whatever the theme's: that palette's `contrast` token, or the text on the `shade` given, or on the one after the palette's name. A palette that is itself a virtual colour stands for the one it takes in the scheme.
 * @public
 */
export function getVirtualColorContrast(
  value: { readonly light: string; readonly dark: string },
  theme: OsechiTheme,
  colorScheme: Exclude<OsechiColorScheme, "auto">,
  shade?: PrimaryShade,
): string {
  const color = colorScheme === "dark" ? value.dark : value.light;
  const read = themeColorOf(color, theme);
  if (read.kind !== "palette") return getContrastColor({ color, theme, autoContrast: true });
  const at = shade ?? read.shade;
  return at === undefined
    ? `var(${paletteToken(paletteBehind(read.palette, colorScheme, theme), contrastShade)})`
    : textOnShade(read.palette, `${at}`, theme, colorScheme);
}

/**
 * The CSS value of a colour as a filled component given it as `color` paints it: a palette given without a shade at the theme's `primaryShade` in each scheme, or the library's `monochrome` at shade 6, a palette's shade, `white` and `black` as their tokens, a CSS colour as given, and the theme's primary colour for none or for text that names no colour. `dimmed` and `bright`, which the style props take and `color` does not, give the theme's palette of that name. When it has none, `dimmed` gives the muted token, and `bright` the black token in the light scheme and the white one in the dark.
 * @public
 */
export function getThemeColor(color: string | null | undefined, theme: OsechiTheme): string {
  const read = themeColorOf(color, theme);
  switch (read.kind) {
    case "literal":
      return read.value;
    case "black or white":
      return blackOrWhiteText(read.name);
    case "text colour":
      return textColours[read.name];
    default: {
      const [light, dark] = (["light", "dark"] as const).map(
        (scheme) => `var(${paletteToken(read.palette, shadeAt(read, theme, scheme))})`,
      );
      return perScheme(light, dark);
    }
  }
}

export function hoverColorOf(palette: string | undefined, theme: OsechiTheme): string {
  const name = palette ?? primaryName;
  const [light, dark] = (["light", "dark"] as const).map((scheme) => {
    const shade = isMonochromeIn(scheme, name, theme) ? solidShade : getPrimaryShade(theme, scheme);
    return `var(${paletteToken(name, `${hoverOf(shade)}`)})`;
  });
  return perScheme(light, dark);
}

/**
 * `getContrastColor` of the theme's primary colour in the scheme.
 * @public
 */
export function getPrimaryContrastColor(
  theme: OsechiTheme,
  colorScheme: Exclude<OsechiColorScheme, "auto">,
): string {
  return getContrastColor({ color: undefined, theme, colorScheme });
}

function namesAColor(given: unknown, theme: OsechiTheme): given is string {
  return isTextColour(given) || parseColor(given, shadeCountsOf(theme)) !== undefined;
}

function stopOf(given: unknown, theme: OsechiTheme): string | undefined {
  return namesAColor(given, theme) ? getThemeColor(given, theme) : undefined;
}

const gradientStops = ["from", "to", "deg"] as const;

type GradientStops = { readonly [Stop in (typeof gradientStops)[number]]?: string };

function gradientStopsOf(given: unknown, theme: OsechiTheme): GradientStops {
  if (!isRecord(given)) return {};
  const stops = {
    from: stopOf(given.from, theme),
    to: stopOf(given.to, theme),
    deg: Number.isFinite(given.deg) ? `${String(given.deg)}deg` : undefined,
  };
  return Object.fromEntries(Object.entries(stops).filter(([, value]) => value !== undefined));
}

export function gradientOf(given: unknown, theme: OsechiTheme): Record<string, string> {
  const stops = gradientStopsOf(given, theme);
  return Object.fromEntries(
    gradientStops.flatMap((stop) => {
      const value = stops[stop];
      return value === undefined ? [] : [[gradientProperties[stop], value]];
    }),
  );
}

/**
 * The gradient the `gradient` variant paints for the given gradient: its colours and angle over the theme's `defaultGradient` over the library's, from `#228be6` to `#15aabf` at 45 degrees, with its stops at 0% and 100%. Its colours are written as `getThemeColor` gives them, and one that names no colour falls back as one not given does.
 * @public
 */
export function getGradient(gradient: OsechiGradient | undefined, theme: OsechiTheme): string {
  const { from, to, deg } = {
    ...defaultGradient,
    ...gradientStopsOf(theme.defaultGradient, theme),
    ...gradientStopsOf(gradient, theme),
  };
  return `linear-gradient(${deg}, ${from} 0%, ${to} 100%)`;
}
