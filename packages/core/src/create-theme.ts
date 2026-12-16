import {
  colorClass,
  isPalette,
  isPrimaryShade,
  type Palette,
  paletteToken,
  primaryName,
  type PrimaryShade,
  schemeToggles,
  shadeClass,
  shadeProperty,
  shades,
  whiteTextClass,
} from "#/src/color-table.ts";
import { contrastingText } from "#/src/color-rules.ts";
import { gradientOf, type OsechiGradient } from "#/src/colors.ts";
import { colorSchemeAttribute } from "#/src/color-schemes.ts";
import { warnInTheBrowserDuringDevelopment } from "#/src/development-warning.ts";
import { type Scale } from "#/src/style-prop-table.ts";
import { declarable } from "#/src/css-syntax.ts";
import { cssValue, type ScaleKey, type ScaleValue, tokenOf } from "#/src/style-props.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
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
  {
    path: "fontFamily",
    token: "--osechi-font-family",
    of: (theme: OsechiTheme) => theme.fontFamily,
  },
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
  /** `headings.fontFamily` defaults to the same stack as the theme's `fontFamily` default, and does not follow a theme's `fontFamily`. */
  headings?: { fontFamily?: string | null };
  primaryColor?: Exclude<Palette, typeof primaryName>;
  /** The shade a palette's `filled` variant paints and, one darker, hovers (shade 8 for 9): one for both schemes, or one for each. Shade 6 unless given. */
  primaryShade?: PrimaryShade | { light: PrimaryShade; dark: PrimaryShade };
  /** The radius of a component that takes `radius` and is given none, in place of its own: a key of the `radius` scale, a number of pixels or any CSS length. */
  defaultRadius?: ScaleValue<"radius"> | null;
  /** The `gradient` variant's colours and angle where a component is given no `gradient`. */
  defaultGradient?: OsechiGradient;
  /** Keyed by the name a component is exported under, as `Button` or `GridCol`. */
  components?: ThemeComponents;
};

const characterThatLeavesItsPlace = /[<!\\]|\/\*/;

const unquotedUrlThatHoldsAQuote = /url\(\s*[^'"\s)][^)]*['"(]/i;

const closerOf: Readonly<Record<string, string>> = { "(": ")", "[": "]" };

const quotes = ['"', "'"];

const lineBreaks = ["\n", "\r", "\f"];

function isClosed(text: string): boolean {
  const open: string[] = [];
  let quote: string | undefined;
  for (const character of text) {
    if (quote !== undefined) {
      if (lineBreaks.includes(character)) return false;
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

export function isWritable(text: string): boolean {
  return (
    declarable(text) !== undefined &&
    !characterThatLeavesItsPlace.test(text) &&
    !unquotedUrlThatHoldsAQuote.test(text) &&
    isClosed(text)
  );
}

export function isWritableValue(value: unknown): value is string {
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
    (shade) => `${paletteToken(primaryName, shade)}:var(${paletteToken(primaryColor, shade)});`,
  );
}

type ShadePair = Readonly<Record<keyof typeof schemeToggles, PrimaryShade>>;

export function shadePairOf(given: unknown): ShadePair | undefined {
  if (isPrimaryShade(given)) return { light: given, dark: given };
  return isRecord(given) && isPrimaryShade(given.light) && isPrimaryShade(given.dark)
    ? { light: given.light, dark: given.dark }
    : undefined;
}

function hoverOf(shade: PrimaryShade): number {
  return shade === 9 ? 8 : shade + 1;
}

function perScheme(pair: ShadePair, shadeOf: (shade: PrimaryShade) => number): string {
  const [light, dark] = [pair.light, pair.dark].map(
    (shade) => `var(${shadeProperty(String(shadeOf(shade)))})`,
  );
  return light === dark
    ? light
    : `var(${schemeToggles.dark},${light}) var(${schemeToggles.light},${dark})`;
}

function primaryShadeDeclarationsOf(primaryShade: unknown): string[] {
  const pair = shadePairOf(primaryShade);
  if (pair === undefined) return [];
  return [
    `${shadeProperty("filled")}:${perScheme(pair, (shade) => shade)};`,
    `${shadeProperty("filled-hover")}:${perScheme(pair, hoverOf)};`,
  ];
}

function primaryContrastDeclarationsOf(primaryShade: unknown): string[] {
  return shadePairOf(primaryShade) === undefined
    ? []
    : [`${shadeProperty("contrast")}:${contrastingText(`var(${shadeProperty("filled")})`)};`];
}

function gradientDeclarationsOf(defaultGradient: unknown): string[] {
  return Object.entries(gradientOf(defaultGradient))
    .filter(([, value]) => isWritableValue(value))
    .map(([property, value]) => `${property}:${value};`);
}

function defaultRadiusDeclarationsOf(given: unknown): string[] {
  const written =
    typeof given === "string" || (typeof given === "number" && Number.isFinite(given))
      ? cssValue({ kind: "length", scale: scaleOfThemeKey.radius }, given)
      : undefined;
  return isWritableValue(written) ? [`${defaultRadius.property}:${written};`] : [];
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

export function themeStyleSheet(
  theme: OsechiTheme,
  selector: string,
  resolved: readonly string[] = [],
): string | undefined {
  const placed: [rule: (block: string) => string, declarations: readonly string[]][] = [
    [
      (block) => `:where(${selector})${block}`,
      [
        ...scaleDeclarationsOf(theme),
        ...fontDeclarationsOf(theme),
        ...defaultRadiusDeclarationsOf(theme.defaultRadius),
        ...gradientDeclarationsOf(theme.defaultGradient),
      ],
    ],
    [
      (block) => `@scope (${selector}){:where(:scope,[${colorSchemeAttribute}])${block}}`,
      primaryDeclarationsOf(theme.primaryColor),
    ],
    [
      (block) => `@scope (${selector}){:where(.${colorClass}:not(.${shadeClass}))${block}}`,
      primaryShadeDeclarationsOf(theme.primaryShade),
    ],
    [
      (block) =>
        `@scope (${selector}){:where(.${colorClass}:not(.${shadeClass},.${whiteTextClass}))${block}}`,
      primaryContrastDeclarationsOf(theme.primaryShade),
    ],
    [(block) => `@scope (${selector}){:where(:scope,[${colorSchemeAttribute}])${block}}`, resolved],
  ];
  const rules = placed.flatMap(([rule, declarations]) =>
    declarations.length === 0 ? [] : [rule(`{${declarations.join("")}}`)],
  );
  if (rules.length === 0 || !isWritable(selector)) return undefined;
  return rules.join("");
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
