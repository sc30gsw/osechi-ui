import {
  cssColorFunctions,
  hexDigitCounts,
  hexDigits,
  isCssColorKeyword,
} from "#/src/css-colors.ts";
import { declarable } from "#/src/css-syntax.ts";

export const palettes = [
  "dark",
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
] as const;

export const shades = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "contrast"] as const;

type TokenPalette = (typeof palettes)[number];
export type Shade = (typeof shades)[number];

export const primaryName = "primary";
export const primaryPalette = "blue" satisfies TokenPalette;

type OwnPalette = TokenPalette | typeof primaryName;

export const paletteAliases = {
  orange: "yellow",
} as const satisfies Record<string, TokenPalette>;

export type Palette = OwnPalette | keyof typeof paletteAliases;

export const colorClassPrefix = "osechic";
export const variantAttribute = "data-variant";
export const colorClass = colorClassPrefix;
export const colorProperty = `--${colorClassPrefix}-color`;
export const shadeClass = `${colorClassPrefix}-shade`;
export const customColorClass = `${colorClassPrefix}-custom`;
export const autoContrastClass = `${colorClassPrefix}-auto`;
export const contrastShade = "contrast" satisfies Shade;
export const textWithoutAPalette = "white";
export const contrastLuminance = Math.sqrt(1.05 * 0.05) - 0.05;
export const luminanceWeights = { r: 0.2126, g: 0.7152, b: 0.0722 } as const;

export const slotDefaults = {
  "--osechic-variant-background": "transparent",
  "--osechic-variant-hover": "var(--osechic-variant-background)",
  "--osechic-variant-color": "currentColor",
  "--osechic-variant-border": "transparent",
} as const;

type ColourToken = `--osechi-color-${string}`;
type VariantSlot = keyof typeof slotDefaults;
export const writtenColor = "color";

type SlotValue = Shade | "transparent" | ColourToken;
export type Mix = readonly [percent: number, toward: SlotValue];
export type ColorSlotValue = SlotValue | typeof writtenColor | Mix;

export type VariantRow = {
  readonly palette: Readonly<Record<VariantSlot, SlotValue>>;
  readonly color: Readonly<Record<VariantSlot, ColorSlotValue>>;
};

const neutral = {
  "--osechic-variant-background": "--osechi-color-surface",
  "--osechic-variant-hover": "--osechi-color-body",
  "--osechic-variant-color": "--osechi-color-text",
  "--osechic-variant-border": "--osechi-color-border",
} as const;

export const colorVariantTable = {
  default: { palette: neutral, color: neutral },
  filled: {
    palette: {
      "--osechic-variant-background": "6",
      "--osechic-variant-hover": "7",
      "--osechic-variant-color": "contrast",
      "--osechic-variant-border": "transparent",
    },
    color: {
      "--osechic-variant-background": writtenColor,
      "--osechic-variant-hover": [90, "contrast"],
      "--osechic-variant-color": "contrast",
      "--osechic-variant-border": "transparent",
    },
  },
  light: {
    palette: {
      "--osechic-variant-background": "1",
      "--osechic-variant-hover": "2",
      "--osechic-variant-color": "9",
      "--osechic-variant-border": "transparent",
    },
    color: {
      "--osechic-variant-background": "1",
      "--osechic-variant-hover": "2",
      "--osechic-variant-color": "9",
      "--osechic-variant-border": "transparent",
    },
  },
  outline: {
    palette: {
      "--osechic-variant-background": "transparent",
      "--osechic-variant-hover": "0",
      "--osechic-variant-color": "8",
      "--osechic-variant-border": "8",
    },
    color: {
      "--osechic-variant-background": "transparent",
      "--osechic-variant-hover": [5, "transparent"],
      "--osechic-variant-color": writtenColor,
      "--osechic-variant-border": writtenColor,
    },
  },
  subtle: {
    palette: {
      "--osechic-variant-background": "transparent",
      "--osechic-variant-hover": "1",
      "--osechic-variant-color": "9",
      "--osechic-variant-border": "transparent",
    },
    color: {
      "--osechic-variant-background": "transparent",
      "--osechic-variant-hover": [12, "transparent"],
      "--osechic-variant-color": writtenColor,
      "--osechic-variant-border": "transparent",
    },
  },
  transparent: {
    palette: {
      "--osechic-variant-background": "transparent",
      "--osechic-variant-hover": "transparent",
      "--osechic-variant-color": "9",
      "--osechic-variant-border": "transparent",
    },
    color: {
      "--osechic-variant-background": "transparent",
      "--osechic-variant-hover": "transparent",
      "--osechic-variant-color": writtenColor,
      "--osechic-variant-border": "transparent",
    },
  },
} as const satisfies Record<string, VariantRow>;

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

export function paletteToken(palette: OwnPalette, shade: Shade): ColourToken {
  return `--osechi-color-${palette}-${shade}`;
}

export function shadeProperty(shade: string): string {
  return `--${colorClassPrefix}-shade-${shade}`;
}

export function isPalette(name: unknown): name is Palette {
  return (
    typeof name === "string" &&
    (palettes.some((palette) => palette === name) || name === primaryName || isAlias(name))
  );
}

export function isShade(name: unknown): name is Shade {
  return shades.some((shade) => shade === name);
}

function isAlias(name: string): name is keyof typeof paletteAliases {
  return Object.hasOwn(paletteAliases, name);
}

export const namedPalettes: readonly Palette[] = [
  ...palettes,
  primaryName,
  ...Object.keys(paletteAliases).filter(isAlias),
];

export function ownPaletteOf(palette: Palette): OwnPalette {
  return isAlias(palette) ? paletteAliases[palette] : palette;
}

export function shadeSource(palette: Palette, shade: Shade): ColourToken {
  return paletteToken(ownPaletteOf(palette), shade);
}

export const solidShade = "6" satisfies Shade;
const shadeSeparator = ".";
const hexDigit = `[${hexDigits.join("")}]`;
const colourSyntax = new RegExp(
  `^(?:#(?:${hexDigitCounts.map((count) => `${hexDigit}{${count}}`).join("|")})|(?:${cssColorFunctions.join("|")})\\(.+\\))$`,
);

type ParsedColor =
  | { readonly kind: "palette"; readonly palette: Palette }
  | { readonly kind: "shade"; readonly palette: Palette; readonly value: string }
  | { readonly kind: "colour"; readonly value: string };

export function parseColor(given: unknown): ParsedColor | undefined {
  const text = typeof given === "string" ? declarable(given) : undefined;
  if (text === undefined) return undefined;
  if (isPalette(text)) return { kind: "palette", palette: text };
  const at = text.lastIndexOf(shadeSeparator);
  const palette = text.slice(0, at);
  const shade = text.slice(at + 1);
  if (at > 0 && isPalette(palette) && isShade(shade)) {
    return { kind: "shade", palette, value: `var(${shadeSource(palette, shade)})` };
  }
  return isCssColorKeyword(text) || colourSyntax.test(text)
    ? { kind: "colour", value: text }
    : undefined;
}

export function colorValueOf(written: string): string | undefined {
  const parsed = parseColor(written);
  if (parsed?.kind === "palette") return `var(${shadeSource(parsed.palette, solidShade)})`;
  return parsed?.kind === "shade" ? parsed.value : undefined;
}
