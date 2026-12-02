import {
  isPalette,
  type Palette,
  paletteToken,
  primaryName,
  shades,
  shadeSource,
} from "#/src/color-table.ts";
import { colorSchemeAttribute } from "#/src/color-schemes.ts";
import { warnInTheBrowserDuringDevelopment } from "#/src/development-warning.ts";
import { type Scale } from "#/src/style-prop-table.ts";
import { componentLayer, layerOrder, libraryCascadeLayer } from "#/src/layers.ts";
import { declarable } from "#/src/css-syntax.ts";
import { fontFamilyToken, pageFontFamily } from "#/src/page-font.ts";
import { type ScaleKey, tokenOf } from "#/src/style-props.ts";

export const scaleOfThemeKey = {
  spacing: "spacing",
  radius: "radius",
  fontSizes: "font-size",
  lineHeights: "line-height",
  shadows: "shadow",
} as const satisfies Record<string, Scale>;

export const tokenOfFontKey = {
  fontFamily: fontFamilyToken,
  fontFamilyMonospace: "--solix-font-family-monospace",
} as const;

export const headingsFontToken = "--solix-font-family-headings";

type ThemeKey = keyof typeof scaleOfThemeKey;

export type SolixTheme = {
  [Key in ThemeKey]?: { [Size in ScaleKey<(typeof scaleOfThemeKey)[Key]>]?: string | null };
} & { [Key in keyof typeof tokenOfFontKey]?: string | null } & {
  /** `fontFamily` defaults to the same stack as the page's, and does not follow a theme's `fontFamily`. */
  headings?: { fontFamily?: string | null };
  primaryColor?: Exclude<Palette, typeof primaryName>;
};

const characterThatLeavesItsPlace = /[<!\\]|\/\*/;

const closerOf: Readonly<Record<string, string>> = { "(": ")", "[": "]" };

const quotes = ['"', "'"];

function isClosed(text: string): boolean {
  const open: string[] = [];
  let quote: string | undefined;
  for (const character of text) {
    if (quote !== undefined) {
      if (character === quote) quote = undefined;
    } else if (quotes.includes(character)) {
      quote = character;
    } else if (Object.hasOwn(closerOf, character)) {
      open.push(closerOf[character]);
    } else if (Object.values(closerOf).includes(character) && open.pop() !== character) {
      return false;
    }
  }
  return quote === undefined && open.length === 0;
}

function isWritable(text: string): boolean {
  return (
    declarable(text) !== undefined && !characterThatLeavesItsPlace.test(text) && isClosed(text)
  );
}

function isThemeKey(key: string): key is ThemeKey {
  return Object.hasOwn(scaleOfThemeKey, key);
}

function primaryDeclarationsOf(primaryColor: unknown): string[] {
  if (primaryColor === undefined) return [];
  if (!isPalette(primaryColor) || primaryColor === primaryName) {
    warnInTheBrowserDuringDevelopment(
      () =>
        `theme.primaryColor=${JSON.stringify(primaryColor)} is not a palette other than the ${primaryName}, so the theme leaves the ${primaryName} as it was.`,
    );
    return [];
  }
  return shades.map(
    (shade) => `${paletteToken(primaryName, shade)}:var(${shadeSource(primaryColor, shade)});`,
  );
}

function fontDeclarationsOf(theme: SolixTheme): string[] {
  const given = [
    [tokenOfFontKey.fontFamily, theme.fontFamily],
    [tokenOfFontKey.fontFamilyMonospace, theme.fontFamilyMonospace],
    [headingsFontToken, theme.headings?.fontFamily],
  ] as const;
  return given.flatMap(([token, value]) =>
    typeof value === "string" && isWritable(value) ? [`${token}:${value};`] : [],
  );
}

function scaleDeclarationsOf(theme: SolixTheme): string[] {
  return Object.entries(theme).flatMap(([key, sizes]) => {
    if (!isThemeKey(key) || typeof sizes !== "object" || sizes === null) return [];
    return Object.entries(sizes).flatMap(([size, value]) => {
      const token = tokenOf(scaleOfThemeKey[key], size);
      return token !== undefined && typeof value === "string" && isWritable(value)
        ? [`${token}:${value};`]
        : [];
    });
  });
}

export function themeStyleSheet(theme: SolixTheme, selector: string): string | undefined {
  const placed: [rule: (block: string) => string, declarations: string[]][] = [
    [
      (block) => `${selector}${block}`,
      [...scaleDeclarationsOf(theme), ...fontDeclarationsOf(theme)],
    ],
    [
      (block) => `@layer ${componentLayer}{${selector}${block}}`,
      typeof theme.fontFamily === "string" && isWritable(theme.fontFamily)
        ? [`${pageFontFamily};`]
        : [],
    ],
    [
      (block) => `@scope (${selector}){:where(:scope,[${colorSchemeAttribute}])${block}}`,
      primaryDeclarationsOf(theme.primaryColor),
    ],
  ];
  const rules = placed.flatMap(([rule, declarations]) =>
    declarations.length === 0 ? [] : [rule(`{${declarations.join("")}}`)],
  );
  if (rules.length === 0 || !isWritable(selector)) return undefined;
  return `${layerOrder}@layer ${libraryCascadeLayer}{${rules.join("")}}`;
}

export function createTheme(theme: SolixTheme): SolixTheme {
  return theme;
}
