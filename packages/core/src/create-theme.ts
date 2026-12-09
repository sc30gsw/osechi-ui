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
import { isRecord } from "#/src/box-mod.ts";
import type { JSX, ValidComponent } from "@solidjs/web";
import type * as Library from "#/src/index.ts";
import type { ElementKey, Fixed } from "#/src/parts.ts";

export const scaleOfThemeKey = {
  spacing: "spacing",
  radius: "radius",
  fontSizes: "font-size",
  lineHeights: "line-height",
  shadows: "shadow",
} as const satisfies Record<string, Scale>;

export const themeFonts = [
  { path: "fontFamily", token: fontFamilyToken, of: (theme: OsechiTheme) => theme.fontFamily },
  {
    path: "fontFamilyMonospace",
    token: "--osechi-font-family-monospace",
    of: (theme: OsechiTheme) => theme.fontFamilyMonospace,
  },
  {
    path: "headings.fontFamily",
    token: "--osechi-font-family-headings",
    of: (theme: OsechiTheme) => theme.headings?.fontFamily,
  },
] as const;

type ThemeKey = keyof typeof scaleOfThemeKey;

type Exports = typeof Library;

type PropsOf<Component> = Component extends (props: infer Props) => unknown ? Props : never;

type Themed = {
  [Name in keyof Exports]: Exports[Name] extends (props: infer Props) => unknown
    ? "classes" extends keyof Props
      ? Name
      : never
    : never;
}[keyof Exports];

type Factories<
  Components extends Record<keyof Components, Statics>,
  Elements extends ElementKey,
> = Components & Record<never, Elements>;

type ElementValued<Props> = {
  [Key in keyof Props]-?: 0 extends 1 & Props[Key]
    ? never
    : JSX.Element extends Props[Key]
      ? Key
      : never;
}[keyof Props];

type Statics = { readonly extend: unknown; readonly withProps: unknown };

type ThemedExports = Factories<
  Pick<Exports, Themed>,
  { [Name in Themed]: ElementValued<PropsOf<Exports[Name]>> }[Themed]
>;

export type ThemeComponent<Props> = {
  /** Each fills a prop the component is given `undefined`, `null` or nothing for, over the component's own default and under `withProps`. It gives no `value`, `defaultValue` or `onChange`, so `null` given to one of them keeps its meaning, and no `children`, `leftSection` or `rightSection`: one element would be one node for every instance, so a theme gives text and values, and an element is the component's to render. */
  defaultProps?: {
    readonly [Key in keyof Fixed<Props>]?: Key extends "component"
      ? ValidComponent
      : Fixed<Props>[Key];
  };
  /** They go next to each part's own classes, beside the ones the component is given. */
  classes?: Props extends { classes?: infer Given } ? Given : never;
  /** Each part's declarations sit under the `styles` the component is given. */
  styles?: Props extends { styles?: infer Given } ? Given : never;
  /** Each part's custom properties sit over this entry's `styles` and under the `styles` and `vars` the component is given. */
  vars?: Props extends { vars?: infer Given } ? Given : never;
};

type ThemeComponents = {
  readonly [Name in Themed]?: ThemeComponent<PropsOf<ThemedExports[Name]>>;
};

export type OsechiTheme = {
  [Key in ThemeKey]?: { [Size in ScaleKey<(typeof scaleOfThemeKey)[Key]>]?: string | null };
} & {
  fontFamily?: string | null;
  fontFamilyMonospace?: string | null;
  /** `fontFamily` defaults to the same stack as the page's, and does not follow a theme's `fontFamily`. */
  headings?: { fontFamily?: string | null };
  primaryColor?: Exclude<Palette, typeof primaryName>;
  /** Keyed by the name a component is exported under, as `Button` or `GridCol`. */
  components?: ThemeComponents;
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

function isWritableValue(value: unknown): value is string {
  return typeof value === "string" && isWritable(value);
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

function fontDeclarationsOf(theme: OsechiTheme): string[] {
  return themeFonts.flatMap(({ token, of }) => {
    const value = of(theme);
    return isWritableValue(value) ? [`${token}:${value};`] : [];
  });
}

function scaleDeclarationsOf(theme: OsechiTheme): string[] {
  return Object.entries(theme).flatMap(([key, sizes]) => {
    if (!isThemeKey(key) || typeof sizes !== "object" || sizes === null) return [];
    return Object.entries(sizes).flatMap(([size, value]) => {
      const token = tokenOf(scaleOfThemeKey[key], size);
      return token !== undefined && isWritableValue(value) ? [`${token}:${value};`] : [];
    });
  });
}

export function themeStyleSheet(theme: OsechiTheme, selector: string): string | undefined {
  const placed: [rule: (block: string) => string, declarations: string[]][] = [
    [
      (block) => `${selector}${block}`,
      [...scaleDeclarationsOf(theme), ...fontDeclarationsOf(theme)],
    ],
    [
      (block) => `@layer ${componentLayer}{${selector}${block}}`,
      isWritableValue(theme.fontFamily) ? [`${pageFontFamily};`] : [],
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

export function createTheme(theme: OsechiTheme): OsechiTheme {
  return theme;
}

export const isGiven = (value: unknown) => value !== undefined && value !== null;

export function mergeThemes(outer: OsechiTheme, inner: OsechiTheme | undefined): OsechiTheme {
  if (!isRecord(inner)) return outer;
  const merged: OsechiTheme = { ...outer };
  for (const [key, value] of Object.entries(inner).filter(([, each]) => isGiven(each))) {
    const before = Object.hasOwn(outer, key) ? Reflect.get(outer, key) : undefined;
    const given = isRecord(value)
      ? Object.fromEntries(Object.entries(value).filter(([, each]) => isGiven(each)))
      : value;
    Reflect.defineProperty(merged, key, {
      value: isRecord(before) && isRecord(given) ? { ...before, ...given } : given,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return merged;
}

export type ThemeEntry = {
  readonly defaultProps: Readonly<Record<string, unknown>>;
  readonly classes?: unknown;
  readonly styles?: unknown;
  readonly vars?: unknown;
};

export function themeEntryOf(theme: OsechiTheme, component: string): ThemeEntry {
  const components: unknown = theme.components;
  const entry =
    isRecord(components) && Object.hasOwn(components, component)
      ? components[component]
      : undefined;
  if (!isRecord(entry)) return { defaultProps: {} };
  const defaults = entry.defaultProps;
  return {
    defaultProps: Object.fromEntries(
      isRecord(defaults)
        ? Object.entries(defaults).filter(([key, value]) => key !== "__proto__" && isGiven(value))
        : [],
    ),
    classes: entry.classes,
    styles: entry.styles,
    vars: entry.vars,
  };
}
