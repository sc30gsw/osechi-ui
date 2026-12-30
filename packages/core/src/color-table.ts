import {
  cssColorFunctions,
  hexDigitCounts,
  hexDigits,
  isCssColorKeyword,
} from "#/src/css-colors.ts";
import { declarable } from "#/src/css-syntax.ts";
import { isRecord } from "#/src/box-mod.ts";
import type { tokens } from "#/src/tokens.stylex.ts";

export const palettes = [
  "dark",
  "monochrome",
  "gray",
  "red",
  "pink",
  "grape",
  "violet",
  "indigo",
  "blue",
  "cyan",
  "teal",
  "green",
  "lime",
  "yellow",
  "orange",
] as const;

export const shades = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "contrast"] as const;

type TokenPalette = (typeof palettes)[number];
export type Shade = (typeof shades)[number];

export const shadeNumbers = shades.filter((shade) => shade !== "contrast");

export type AnyShade = Shade | `${number}`;

export const primaryName = "primary";
export const primaryPalette = "blue" satisfies TokenPalette;

export type LibraryPalette = TokenPalette | typeof primaryName;

/**
 * Each key names a palette that `color` and a virtual colour take, and each key but `primary` one that `primaryColor` takes. A theme's `colors` adds a palette at run time; to type it, add its name as a key set to `true`: `declare module "@osechi/core" { interface OsechiPalettes { brand: true } }`.
 * @public
 */
export interface OsechiPalettes extends Record<LibraryPalette, true> {}

export type Palette = Extract<keyof OsechiPalettes, string>;

export const colorClassPrefix = "osechic";
export const variantAttribute = "data-variant";
export const colorClass = colorClassPrefix;
export const colorProperty = `--${colorClassPrefix}-color`;
export const shadeClass = `${colorClassPrefix}-shade`;
export const customColorClass = `${colorClassPrefix}-custom`;
export const whiteTextClass = `${colorClassPrefix}-white-text`;
const libraryClasses: readonly string[] = [
  colorClass,
  shadeClass,
  customColorClass,
  whiteTextClass,
];
export const contrastShade = "contrast" satisfies Shade;
export const blackAndWhite = {
  white: { token: "--osechi-color-white", value: "#fff" },
  black: { token: "--osechi-color-black", value: "#000" },
} as const;
export function blackOrWhiteText(name: keyof typeof blackAndWhite): string {
  return `var(${blackAndWhite[name].token},${blackAndWhite[name].value})`;
}

export const textWithoutAPalette = blackOrWhiteText("white");
export const contrastLuminance = Math.sqrt(1.05 * 0.05) - 0.05;
export const luminanceThresholdProperty = "--osechi-luminance-threshold";
export const luminanceWeights = { r: 0.2126, g: 0.7152, b: 0.0722 } as const;

export const slotDefaults = {
  "--osechic-variant-background": "transparent",
  "--osechic-variant-hover": "var(--osechic-variant-background)",
  "--osechic-variant-color": "currentColor",
  "--osechic-variant-border": "transparent",
  "--osechic-variant-image": "none",
} as const;

export const filledShades = { filled: "6", "filled-hover": "7" } as const satisfies Record<
  string,
  Shade
>;

type Filled = keyof typeof filledShades;

const primaryShades = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export type PrimaryShade = (typeof primaryShades)[number];

function isPrimaryShade(value: unknown): value is PrimaryShade {
  return primaryShades.some((shade) => shade === value);
}

export const schemeToggles = { light: "--osechic-in-light", dark: "--osechic-in-dark" } as const;

export type ShadePair = Readonly<Record<keyof typeof schemeToggles, PrimaryShade>>;

export function shadePairOf(given: unknown): ShadePair | undefined {
  if (isPrimaryShade(given)) return { light: given, dark: given };
  return isRecord(given) && isPrimaryShade(given.light) && isPrimaryShade(given.dark)
    ? { light: given.light, dark: given.dark }
    : undefined;
}

export function perScheme(light: string, dark: string): string {
  return light === dark
    ? light
    : `var(${schemeToggles.dark},${light}) var(${schemeToggles.light},${dark})`;
}

export const mutedToken = "--osechi-color-muted" satisfies Extract<keyof typeof tokens, string>;

export const textColours = {
  dimmed: `var(${mutedToken})`,
  bright: perScheme(blackOrWhiteText("black"), blackOrWhiteText("white")),
} as const;

export const monochromePalette = "monochrome" satisfies TokenPalette;

const monochromeMixes: Partial<Record<Shade, Readonly<Record<keyof typeof schemeToggles, Mix>>>> = {
  "0": { light: [8, "transparent"], dark: [12, "transparent"] },
  "1": { light: [8, "transparent"], dark: [12, "transparent"] },
  "2": { light: [12, "transparent"], dark: [18, "transparent"] },
  "7": { light: [85, "--osechi-color-body"], dark: [85, "--osechi-color-body"] },
};

function brightMixed([percent, toward]: Mix): string {
  const other = toward.startsWith("--") ? `var(${toward})` : toward;
  return `color-mix(in srgb,${textColours.bright} ${percent}%,${other})`;
}

export function monochromeValue(shade: Shade): string {
  if (shade === contrastShade) {
    return perScheme(blackOrWhiteText("white"), blackOrWhiteText("black"));
  }
  const mixes = monochromeMixes[shade];
  return mixes === undefined
    ? textColours.bright
    : perScheme(brightMixed(mixes.light), brightMixed(mixes.dark));
}

export type TextColour = keyof typeof textColours;

export function isTextColour(name: unknown): name is TextColour {
  return typeof name === "string" && Object.hasOwn(textColours, name);
}

export const gradientProperties = {
  from: "--osechic-gradient-from",
  to: "--osechic-gradient-to",
  deg: "--osechic-gradient-deg",
} as const;

export const defaultGradient = { from: "#228be6", to: "#15aabf", deg: "45deg" } as const;

export const gradientImage = `linear-gradient(${(["deg", "from", "to"] as const)
  .map((key) => `var(${gradientProperties[key]},${defaultGradient[key]})`)
  .join(",")})`;

type ColourToken = `--osechi-color-${string}`;
type VariantSlot = keyof typeof slotDefaults;
export const writtenColor = "color";

type SlotValue = Shade | Filled | "transparent" | "none" | "gradient" | ColourToken;
export type Mix = readonly [percent: number, toward: SlotValue];
export type ColorSlotValue = SlotValue | typeof writtenColor | Mix;

export type VariantRow = {
  readonly palette: Readonly<Record<VariantSlot, SlotValue>>;
  readonly color: Readonly<Record<VariantSlot, ColorSlotValue>>;
};

const neutral = {
  "--osechic-variant-background": "--osechi-color-raised",
  "--osechic-variant-hover": "--osechi-color-raised-hover",
  "--osechic-variant-color": "--osechi-color-text",
  "--osechic-variant-border": "transparent",
  "--osechic-variant-image": "none",
} as const;

const plain = {
  "--osechic-variant-background": "transparent",
  "--osechic-variant-hover": "transparent",
  "--osechic-variant-color": "--osechi-color-text",
  "--osechic-variant-border": "transparent",
  "--osechic-variant-image": "none",
} as const;

const outlinedSurface = {
  "--osechic-variant-background": "--osechi-color-surface",
  "--osechic-variant-hover": "--osechi-color-surface",
  "--osechic-variant-color": "--osechi-color-text",
  "--osechic-variant-border": "--osechi-color-border",
  "--osechic-variant-image": "none",
} as const;

const neutralFill = {
  ...neutral,
  "--osechic-variant-background": "--osechi-color-default",
  "--osechic-variant-hover": "--osechi-color-default-hover",
} as const;

const onTheSurface = {
  background: "--osechi-color-surface",
  hover: "--osechi-color-surface-secondary",
} as const;

export const colorVariantTable = {
  default: { palette: neutral, color: neutral },
  dot: { palette: outlinedSurface, color: outlinedSurface },
  filled: {
    palette: {
      "--osechic-variant-background": "filled",
      "--osechic-variant-hover": "filled-hover",
      "--osechic-variant-color": "contrast",
      "--osechic-variant-border": "transparent",
      "--osechic-variant-image": "none",
    },
    color: {
      "--osechic-variant-background": writtenColor,
      "--osechic-variant-hover": [90, "contrast"],
      "--osechic-variant-color": "contrast",
      "--osechic-variant-border": "transparent",
      "--osechic-variant-image": "none",
    },
  },
  light: {
    palette: {
      "--osechic-variant-background": "1",
      "--osechic-variant-hover": "2",
      "--osechic-variant-color": "9",
      "--osechic-variant-border": "transparent",
      "--osechic-variant-image": "none",
    },
    color: {
      "--osechic-variant-background": "1",
      "--osechic-variant-hover": "2",
      "--osechic-variant-color": "9",
      "--osechic-variant-border": "transparent",
      "--osechic-variant-image": "none",
    },
  },
  none: { palette: plain, color: plain },
  outline: {
    palette: {
      "--osechic-variant-background": "transparent",
      "--osechic-variant-hover": "0",
      "--osechic-variant-color": "8",
      "--osechic-variant-border": "8",
      "--osechic-variant-image": "none",
    },
    color: {
      "--osechic-variant-background": "transparent",
      "--osechic-variant-hover": [5, "transparent"],
      "--osechic-variant-color": writtenColor,
      "--osechic-variant-border": writtenColor,
      "--osechic-variant-image": "none",
    },
  },
  rail: { palette: neutralFill, color: neutralFill },
  subtle: {
    palette: {
      "--osechic-variant-background": "transparent",
      "--osechic-variant-hover": "1",
      "--osechic-variant-color": "9",
      "--osechic-variant-border": "transparent",
      "--osechic-variant-image": "none",
    },
    color: {
      "--osechic-variant-background": "transparent",
      "--osechic-variant-hover": [12, "transparent"],
      "--osechic-variant-color": writtenColor,
      "--osechic-variant-border": "transparent",
      "--osechic-variant-image": "none",
    },
  },
  transparent: {
    palette: {
      "--osechic-variant-background": "transparent",
      "--osechic-variant-hover": "transparent",
      "--osechic-variant-color": "9",
      "--osechic-variant-border": "transparent",
      "--osechic-variant-image": "none",
    },
    color: {
      "--osechic-variant-background": "transparent",
      "--osechic-variant-hover": "transparent",
      "--osechic-variant-color": writtenColor,
      "--osechic-variant-border": "transparent",
      "--osechic-variant-image": "none",
    },
  },
  white: {
    palette: {
      "--osechic-variant-background": onTheSurface.background,
      "--osechic-variant-hover": onTheSurface.hover,
      "--osechic-variant-color": "8",
      "--osechic-variant-border": "transparent",
      "--osechic-variant-image": "none",
    },
    color: {
      "--osechic-variant-background": onTheSurface.background,
      "--osechic-variant-hover": onTheSurface.hover,
      "--osechic-variant-color": writtenColor,
      "--osechic-variant-border": "transparent",
      "--osechic-variant-image": "none",
    },
  },
  gradient: {
    palette: {
      "--osechic-variant-background": "filled",
      "--osechic-variant-hover": "filled",
      "--osechic-variant-color": "contrast",
      "--osechic-variant-border": "transparent",
      "--osechic-variant-image": "gradient",
    },
    color: {
      "--osechic-variant-background": writtenColor,
      "--osechic-variant-hover": writtenColor,
      "--osechic-variant-color": "contrast",
      "--osechic-variant-border": "transparent",
      "--osechic-variant-image": "gradient",
    },
  },
} as const satisfies Record<string, VariantRow>;

/** @public */
export type ColorVariant = keyof typeof colorVariantTable;

export const tintShades = {
  "1": [15, "transparent"],
  "2": [20, "transparent"],
} as const satisfies Partial<Record<Shade, Mix>>;

export const derivedShades = {
  "0": [8, "transparent"],
  "3": [35, "--osechi-color-body"],
  "4": [50, "--osechi-color-body"],
  "5": [75, "--osechi-color-body"],
  "8": [55, "--osechi-color-text"],
  "9": [70, "--osechi-color-text"],
} as const satisfies Partial<Record<Shade, Mix>>;

export function paletteClass(palette: string): string {
  return `${colorClassPrefix}-${palette}`;
}

export function isLibraryClass(className: string): boolean {
  return libraryClasses.includes(className);
}

export function paletteToken(palette: string, shade: AnyShade): ColourToken {
  return `--osechi-color-${palette}-${shade}`;
}

export function shadeProperty(shade: string): string {
  return `--${colorClassPrefix}-shade-${shade}`;
}

export function isPalette(name: unknown): name is Palette {
  return (
    typeof name === "string" &&
    (palettes.some((palette) => palette === name) || name === primaryName)
  );
}

export function isShade(name: unknown): name is Shade {
  return shades.some((shade) => shade === name);
}

export type ShadeCountOf = (palette: string) => number | undefined;

export function shadesOfTheLibrary(palette: string): number | undefined {
  return isPalette(palette) ? shadeNumbers.length : undefined;
}

const shadeNumber = /^(?:0|[1-9]\d*)$/;

function isShadeWithin(count: number, name: string): name is AnyShade {
  return isShade(name) || (shadeNumber.test(name) && Number(name) < count);
}

export const namedPalettes: readonly Palette[] = [...palettes, primaryName];

export const solidShade = "6" satisfies Shade;
const shadeSeparator = ".";
const hexDigit = `[${hexDigits.join("")}]`;
const colourSyntax = new RegExp(
  `^(?:#(?:${hexDigitCounts.map((count) => `${hexDigit}{${count}}`).join("|")})|(?:${cssColorFunctions.join("|")})\\(.+\\))$`,
);

type BlackOrWhite = keyof typeof blackAndWhite;

export type ParsedColor =
  | { readonly kind: "palette"; readonly palette: string }
  | {
      readonly kind: "shade";
      readonly palette: string;
      readonly shade: AnyShade;
      readonly value: string;
    }
  | { readonly kind: "black or white"; readonly name: BlackOrWhite; readonly value: string }
  | { readonly kind: "colour"; readonly value: string };

function isBlackOrWhite(text: string): text is BlackOrWhite {
  return Object.hasOwn(blackAndWhite, text);
}

export function parseColor(
  given: unknown,
  shadeCountOf: ShadeCountOf = shadesOfTheLibrary,
): ParsedColor | undefined {
  const text = typeof given === "string" ? declarable(given) : undefined;
  if (text === undefined) return undefined;
  if (shadeCountOf(text) !== undefined) return { kind: "palette", palette: text };
  const at = text.lastIndexOf(shadeSeparator);
  const palette = text.slice(0, at);
  const shade = text.slice(at + 1);
  const count = at > 0 ? shadeCountOf(palette) : undefined;
  if (count !== undefined && isShadeWithin(count, shade)) {
    return { kind: "shade", palette, shade, value: `var(${paletteToken(palette, shade)})` };
  }
  if (isBlackOrWhite(text)) {
    return { kind: "black or white", name: text, value: blackOrWhiteText(text) };
  }
  return isCssColorKeyword(text) || colourSyntax.test(text)
    ? { kind: "colour", value: text }
    : undefined;
}
