import { pressedMuted } from "#/src/pressable.stylex.ts";
import {
  blackAndWhite,
  colorClass,
  gradientProperties,
  isPalette,
  luminanceThresholdProperty,
  type Palette,
  paletteClass,
  monochromePalette,
  monochromeValue,
  palettes as libraryPalettes,
  paletteToken,
  perScheme,
  primaryName,
  primaryPalette,
  type PrimaryShade,
  type ShadePair,
  shadeClass,
  shadePairOf,
  shadeNumbers,
  shadeProperty,
  shades,
} from "#/src/color-table.ts";
import {
  defaultPrimaryShade,
  getContrastColor,
  getPrimaryShade,
  getVirtualColorContrast,
  gradientOf,
  givenBlackOrWhite,
  givenLuminanceThreshold,
} from "#/src/color-functions.ts";
import { type HeadingLevel, headingLevels } from "#/src/headings.ts";
import type { FocusRing } from "#/src/interaction-classes.ts";
import { fontSmoothing, fontSmoothingOfTheBrowser } from "#/src/font-smoothing.ts";
import { isScale, scaleToken } from "#/src/scale.ts";
import type { Breakpoint } from "#/src/style-prop-table.ts";
import type { QueryWidth } from "#/src/query-width.ts";
import { scaleDeclarationsOf, scaleOfThemeKey, type ThemeKey } from "#/src/theme-scales.ts";
import {
  mergedSurfaces,
  surfaceDeclarationsOf,
  type OsechiThemeSurfaces,
  unsetSurfaces,
} from "#/src/theme-surfaces.ts";
import type { TextWrap } from "#/src/text-wrap.ts";
import { tokenDefaults } from "#/src/token-defaults.ts";
import type { ElementValued } from "#/src/element-valued.ts";
import { declaredBesideAPalette, paletteDeclarations } from "#/src/color-rules.ts";
import type { OsechiGradient } from "#/src/colors.ts";
import { colorSchemeAttribute } from "#/src/color-schemes.ts";
import { shown, warnInTheBrowserDuringDevelopment } from "#/src/development-warning.ts";
import { isWritable, isWritableValue } from "#/src/css-syntax.ts";
import { cssValue, type ScaleKey, type ScaleValue } from "#/src/style-props.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { settled } from "#/src/merge-themes.ts";
import { isRecord } from "#/src/box-mod.ts";
import { isGiven } from "#/src/is-given.ts";
import type { ValidComponent } from "@solidjs/web";
import type * as Library from "#/src/index.ts";
import type { ElementKey, Fixed } from "#/src/defaults.ts";
import {
  isMonochromeIn,
  isPaletteOf,
  type OsechiColorsTuple,
  type OsechiVirtualColor,
  primaryPaletteOf,
  type ThemePalette,
  themePalettesOf,
  warnOnceAboutRefused,
  shadeCountsOf,
} from "#/src/theme-palettes.ts";

type HeadingStyle = {
  fontSize?: string | null;
  lineHeight?: string | null;
  fontWeight?: string | null;
};

function givenScaleOf(given: unknown): string | undefined {
  if (isScale(given)) return String(given);
  if (isGiven(given)) {
    warnInTheBrowserDuringDevelopment(
      () =>
        `theme.scale=${shown(given)} is no number over 0. The theme leaves the scale as it was.`,
    );
  }
  return undefined;
}

export const themeTokens = [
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
  ...(["regular", "medium", "bold"] as const).map((weight) => ({
    path: `fontWeights.${weight}`,
    token: `--osechi-font-weight-${weight}` as const,
    of: (theme: OsechiTheme) => theme.fontWeights?.[weight],
  })),
  {
    path: "scale",
    token: scaleToken,
    of: (theme: OsechiTheme) => givenScaleOf(theme.scale),
  },
  {
    path: "cursorType",
    token: "--osechi-cursor-type",
    of: (theme: OsechiTheme) => theme.cursorType,
  },
  {
    path: "disabledOpacity",
    token: "--osechi-disabled-opacity",
    of: (theme: OsechiTheme) =>
      Number.isFinite(theme.disabledOpacity) ? String(theme.disabledOpacity) : undefined,
  },
  {
    path: "headings.fontFamily",
    token: "--osechi-font-family-headings",
    of: (theme: OsechiTheme) => theme.headings?.fontFamily,
  },
  {
    path: "headings.fontWeight",
    token: "--osechi-font-weight-headings",
    of: (theme: OsechiTheme) => theme.headings?.fontWeight,
  },
  {
    path: "headings.textWrap",
    token: "--osechi-text-wrap-headings",
    of: (theme: OsechiTheme) => theme.headings?.textWrap,
  },
  ...headingLevels.flatMap((heading) =>
    (
      [
        ["fontSize", "font-size"],
        ["lineHeight", "line-height"],
        ["fontWeight", "font-weight"],
      ] as const
    ).map(([key, scale]) => ({
      path: `headings.sizes.${heading}.${key}`,
      token: `--osechi-${scale}-${heading}`,
      of: (theme: OsechiTheme) => theme.headings?.sizes?.[heading]?.[key],
    })),
  ),
] as const;

type Exports = typeof Library;

type Statics = { readonly extend: unknown; readonly withProps: unknown };

type PropsOf<Component> = Component extends (props: infer Props) => unknown ? Props : never;

type Themed = {
  [Name in keyof Exports]: Exports[Name] extends (props: infer Props) => unknown
    ? "classes" extends keyof Props
      ? Name
      : Exports[Name] extends Statics
        ? Name
        : never
    : never;
}[keyof Exports];

type Factories<
  Components extends Record<keyof Components, Statics>,
  Elements extends ElementKey,
> = Components & Record<never, Elements>;

type ThemedExports = Factories<
  Pick<Exports, Themed>,
  { [Name in Themed]: ElementValued<PropsOf<Exports[Name]>> }[Themed]
>;

export type ThemeComponent<Props> = {
  /** Each fills a prop the component is given `undefined`, `null` or nothing for, over the component's own default and under `withProps`. It gives no `value`, `defaultValue` or `onChange`, so `null` given to one of them keeps its meaning, and no `children`, `leftSection` or `rightSection`: one element would be one node for every instance, so a theme gives text and values, and an element is the component's to render. A `cite`, an `errorMessage`, a `loadingMessage`, a `placeholder`, a `prefix`, a `separator`, a `suffix`, a `title`, a `validationError`, a `showLabel` or a `hideLabel` is taken only as text or `false`. */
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

/**
 * The components another package gives a theme beside the library's, each name with its props type: `declare module "@osechi/core" { interface OsechiThemedComponents { Gadget: GadgetProps } }`.
 *
 * @public
 */
export interface OsechiThemedComponents {}

/**
 * The keys an app keeps in a theme's `other`, each with its type: `declare module "@osechi/core" { interface OsechiThemeOther { heroHeight: string } }`. A key that is not declared reads as `unknown`.
 *
 * @public
 */
export interface OsechiThemeOther {
  [key: string]: unknown;
}

type ThemeComponents = {
  readonly [Name in Themed]?: ThemeComponent<PropsOf<ThemedExports[Name]>>;
} & {
  readonly [Name in keyof OsechiThemedComponents]?: ThemeComponent<OsechiThemedComponents[Name]>;
};

/** @public */
export type OsechiTheme = {
  /** A length for each size of the scale, or for shadows a shadow. A name of the app's own, of letters, digits, `_` and `-`, adds a size: `spacing: { huge: "5rem" }` gives `p="huge"`. A `size` of `Text` and `List` names a font size and the line height of the same name, so give a name of your own in both. */
  [Key in ThemeKey]?: {
    [Size in ScaleKey<(typeof scaleOfThemeKey)[Key]>]?: string | null;
  } & Readonly<Record<string, string | null | undefined>>;
} & {
  /** The width of the page each breakpoint starts at: `xs` 36em, `sm` 48em, `md` 62em, `lg` 75em and `xl` 88em unless given. A width is a number and `em`, `rem` or `px`, with no space. A name of the app's own, of letters, digits, `_` and `-`, but no `base` and no width as `40em` or `1200`, adds a breakpoint: `breakpoints: { tablet: "56em" }` gives `p={{ tablet: "lg" }}`; `OsechiBreakpoints` types it. The style props, `hiddenFrom`, `visibleFrom`, the responsive props of the layout components and of a `Carousel` and `createMatches` read them, and so do the values keyed by the width of a container. A value keyed by a breakpoint applies in the order of the widths, not of the names. An entry that is no such width changes nothing. */
  breakpoints?: { [Name in Breakpoint]?: QueryWidth | null } & Readonly<
    Record<string, string | null | undefined>
  >;
  fontFamily?: string | null;
  fontFamilyMonospace?: string | null;
  /** `regular`, 400, is the weight of text, and `medium`, 500, the one of labels, buttons and the titles of an `Alert` and a `Modal`. `bold`, 700, is for an app's own styles, as `var(--osechi-font-weight-bold)`: no component reads it. The headings take theirs from `headings`. */
  fontWeights?: {
    regular?: string | null;
    medium?: string | null;
    bold?: string | null;
  };
  /** Smooths the font of the library's parts, and of the text in them, in grayscale, for the browsers that take it on macOS. `false` gives them the browser's own smoothing. Unless it is given, they take the smoothing of the page around them. */
  fontSmoothing?: boolean | null;
  /** How large the library draws everything: each length in rem of the library, each size of its own and each number of pixels an app gives, `16`, `"16"` or `"16px"`, is multiplied by it. 1 unless given. For a page whose `html` has a font size other than 16px: `scale: 1.6` with 10px, or `scale: 1 / 1.25` with 20px. A length an app writes in another unit, such as `"2rem"`, stays as written, and so do a length in a string that is written into the style as it is, such as one that `top`, `lh`, `flex`, `bg` or `shadow` takes, a number of pixels inside `calc()`, a number that places or draws, as a `Popover`'s `offset` and `arrowSize` and the `size` of a `SemiCircleProgress`, the distance a transition moves, a size of the theme and the width a style starts at. A provider with a `cssVariablesSelector` of its own writes the library's sizes again for its scale, over what a `cssVariablesResolver` around it set. */
  scale?: number | null;
  /** The cursor over an element that a press acts on: `pointer` unless given. A `Dropzone` keeps `pointer`. */
  cursorType?: "default" | "pointer" | null;
  /** The opacity of a disabled part, from 0 to 1: 0.5 unless given. A disabled `Dropzone` does not fade. */
  disabledOpacity?: number | null;
  /** When a part that takes focus shows its ring: `auto`, unless given, at the keyboard's focus, `always` at every focus, a press included, and `never` at none. A field for text and a `ScrollArea` keep their own. Give `never` only with another mark of the focus, or a user of the keyboard cannot see where they are. */
  focusRing?: FocusRing | null;
  /** A class of the app's own for each part that has the ring, in place of the ring and of `focusRing`. The part holds it at all times, a `Text` or a `Paper` that an app may make focusable too, so write its rules under `:focus-visible` or `:focus`. The row of a node in `Tree` holds it while the node around the row takes the focus, so add `:focus-visible > .own-class`. A field for text and a `ScrollArea` keep the library's ring. An empty string drops the class of an outer theme, so `focusRing` applies again. */
  focusClassName?: string | null;
  /** A class of the app's own for each part that moves as it is pressed, such as a `Button`, a `Day`, or an `Avatar` or a `Card` that is a link or a button, in place of that movement. The part holds it unless it is disabled, loading or static, so write its rules under `:active`. An empty string leaves the movement out and adds no class. */
  activeClassName?: string | null;
  /** The font of the headings: `fontFamily` is the theme's `fontFamily` unless given, and an inner theme's `fontFamily` replaces the one of an outer theme's headings too. `fontWeight` is 600 and `textWrap` is `wrap`. `sizes` gives `h1` to `h6` a font size, over the same key of `fontSizes`, a line height, over the one of `lineHeights`, and a weight, over `fontWeight`. */
  headings?: {
    fontFamily?: string | null;
    fontWeight?: string | null;
    textWrap?: TextWrap | null;
    sizes?: { readonly [Key in HeadingLevel]?: HeadingStyle };
  };
  /** Palettes that `color`, `primaryColor` and a gradient's stops name beside the library's, or in place of one of them: ten or more colours from shade 0 up, each past the tenth named as `brand.10` is, none of which names the palette's own tokens, or a `virtualColor` named after its key over two other palettes, each the library's, `primary` or another of these `colors`, a virtual one included. A name starts with a letter and holds only letters, digits, `_` and `-`; it is not `primary`, no CSS colour keyword other than a library palette's name, and none whose palette class is one the library uses, as `shade`, `custom` and `white-text` are; `OsechiPalettes` types it. The types take a shade past the tenth after a name of the app's own, not after a library palette's or `primary`. An entry that is not such a palette writes nothing, and inside a provider given it, it hides a palette of the same name that an outer provider gives, so `color` reads that name as the primary. */
  colors?: Readonly<Record<string, OsechiColorsTuple | OsechiVirtualColor>> | null;
  /** The backgrounds of the light and of the dark scheme: `surfaces: { dark: { page: "#000", panel: "#161616" } }`. A style prop takes one by its name, as `bg="surface-panel"`: `surface-page`, `surface-panel`, `surface-panel-2`, `surface-sunken`, `surface-muted` and `surface-input`. One that is not given keeps the library's colour in its scheme, but `input` follows the `panel`, and an inner theme changes only the ones it gives. The library checks no contrast against them. */
  surfaces?: OsechiThemeSurfaces | null;
  /** `--osechi-color-white`: what `color="white"` paints, the `monochrome` palette in the dark scheme and its text in the light one, the text of `autoContrast={false}`, of a theme palette whose filled shade is a dark hex, `rgb()` or `hsl()` colour, and of a dark colour `getContrastColor` reads. The text a component paints on a shade given after a palette's name or on a CSS colour is pure white. The library reads it with `#fff` in its place, and the provider writes it only when it is given. */
  white?: string | null;
  /** `--osechi-color-black`: what `color="black"` paints, the `monochrome` palette in the light scheme and its text in the dark one, the text of a theme palette whose filled shade is a light hex, `rgb()` or `hsl()` colour, and of a light colour `getContrastColor` reads. The text a component paints on a shade given after a palette's name or on a CSS colour is pure black. The library reads it with `#000` in its place, and the provider writes it only when it is given. */
  black?: string | null;
  /** The `autoContrast` of a component given none: on unless `false`. */
  autoContrast?: boolean | null;
  /** The luminance above which the text is black, in the browser and in the colour functions, on a theme palette of colours, on a shade given after a palette's name, on a CSS colour and, under a `primaryShade` of this theme or an outer one, on a library palette other than `monochrome`: the WCAG crossover, about 0.179, unless given. `monochrome`, and any library palette under no `primaryShade`, keeps its own `contrast` text, and a virtual colour takes the text of the palette it points at in each scheme. */
  luminanceThreshold?: number | null;
  primaryColor?: Exclude<Palette, typeof primaryName>;
  /** The shade a palette's `filled` variant paints and, one darker, hovers (shade 8 for 9): one for both schemes, or one for each. Shade 6 unless given. The library's `monochrome` paints shade 6 whatever it is. */
  primaryShade?: PrimaryShade | { light: PrimaryShade; dark: PrimaryShade };
  /** The radius of a component that takes `radius` and is given none, in place of its own: a key of the `radius` scale, a number of pixels or any CSS length. An inner theme that gives the size of that name another radius changes the default with it. A size named `default` in `radius` is the default itself, over this and over the `defaultRadius` of an inner theme. */
  defaultRadius?: ScaleValue<"radius"> | null;
  /** The `gradient` variant's colours and angle where a component is given no `gradient`. */
  defaultGradient?: OsechiGradient;
  /** Keyed by the name a component is exported under, as `Button` or `GridCol`. */
  components?: ThemeComponents;
  /** An app's own values, which the library does not read: the function forms of `classes`, `styles`, `vars` and `style`, and a `cssVariablesResolver`, receive them with the theme. A `null` in it stays. */
  other?: Partial<OsechiThemeOther> | null;
};

function pointersAt(palette: string, merged: OsechiTheme): string[] {
  const count = shadeCountsOf(merged)(palette) ?? shadeNumbers.length;
  const past = Array.from(
    { length: count - shadeNumbers.length },
    (_, index) => `${shadeNumbers.length + index}` as const,
  );
  return [...shades, ...past].map(
    (shade) => `${paletteToken(primaryName, shade)}:var(${paletteToken(palette, shade)});`,
  );
}

function primaryDeclarationsOf(
  theme: OsechiTheme,
  merged: OsechiTheme,
  redeclared: ReadonlySet<string>,
  isPaletteName: (name: string) => boolean,
): string[] {
  const own = theme.primaryColor;
  const palette = primaryPaletteOf(own, isPaletteName);
  if (palette !== undefined) return pointersAt(palette, merged);
  if (own !== undefined) {
    warnInTheBrowserDuringDevelopment(
      () =>
        `theme.primaryColor=${shown(own)} is not a palette other than the ${primaryName}. The theme leaves the ${primaryName} as it was.`,
    );
  }
  const pointed = primaryPaletteOf(merged.primaryColor, isPaletteName) ?? primaryPalette;
  return redeclared.has(pointed) ? pointersAt(pointed, merged) : [];
}

function hoverOf(shade: PrimaryShade): number {
  return shade === 9 ? 8 : shade + 1;
}

function shadesPerScheme(pair: ShadePair, shadeOf: (shade: PrimaryShade) => number): string {
  const [light, dark] = [pair.light, pair.dark].map(
    (shade) => `var(${shadeProperty(String(shadeOf(shade)))})`,
  );
  return perScheme(light, dark);
}

function filledShadesOf(primaryShade: unknown): [property: string, value: string][] {
  const pair = shadePairOf(primaryShade);
  if (pair === undefined) return [];
  return [
    [shadeProperty("filled"), shadesPerScheme(pair, (shade) => shade)],
    [shadeProperty("filled-hover"), shadesPerScheme(pair, hoverOf)],
  ];
}

function primaryShadeDeclarationsOf(primaryShade: unknown): string[] {
  return filledShadesOf(primaryShade).map(([property, value]) => `${property}:${value};`);
}

function warnAboutPrimaryShade(given: unknown): void {
  if (isGiven(given) && shadePairOf(given) === undefined) {
    warnInTheBrowserDuringDevelopment(
      () =>
        `theme.primaryShade=${shown(given)} is neither a whole number from 0 to 9 nor one for each of light and dark. The theme leaves the shade as it was.`,
    );
  }
}

function blackAndWhiteDeclarationsOf(theme: OsechiTheme): string[] {
  return (["white", "black"] as const).flatMap((name) => {
    const value = givenBlackOrWhite(name, theme);
    return value === undefined ? [] : [`${blackAndWhite[name].token}:${value};`];
  });
}

function monochromeDeclarationsOf(theme: OsechiTheme, merged: OsechiTheme): string[] {
  const givesOne = (each: OsechiTheme) =>
    (["white", "black"] as const).some((name) => givenBlackOrWhite(name, each) !== undefined);
  const { light, dark } = mergedSurfaces(undefined, theme.surfaces);
  const givesThePage = light.page !== undefined || dark.page !== undefined;
  if (
    !(givesOne(theme) || (givesThePage && givesOne(merged))) ||
    themePalettesOf(merged).has(monochromePalette)
  )
    return [];
  return shades.map(
    (shade) => `${paletteToken(monochromePalette, shade)}:${monochromeValue(shade)};`,
  );
}

function luminanceThresholdDeclarationsOf(theme: OsechiTheme): string[] {
  const given = givenLuminanceThreshold(theme);
  return given === undefined ? [] : [`${luminanceThresholdProperty}:${given};`];
}

type DeclaredPalette = ThemePalette | { readonly kind: "library" };

const libraryPalette: DeclaredPalette = { kind: "library" };

function paletteShadesOf(palette: DeclaredPalette): readonly string[] {
  if (palette.kind === "library") return [];
  if (palette.kind === "shades") return palette.shades;
  return shadeNumbers.map((shade) =>
    perScheme(
      `var(${paletteToken(palette.light, shade)})`,
      `var(${paletteToken(palette.dark, shade)})`,
    ),
  );
}

function paletteContrastOf(name: string, palette: DeclaredPalette, merged: OsechiTheme): string {
  if (name === monochromePalette && palette.kind === "library") {
    return monochromeValue("contrast");
  }
  const [light, dark] = (["light", "dark"] as const).map((colorScheme) =>
    palette.kind === "virtual"
      ? getVirtualColorContrast(palette, merged, colorScheme)
      : getContrastColor({
          color: `${name}.${getPrimaryShade(merged, colorScheme)}`,
          theme: merged,
          autoContrast: true,
        }),
  );
  return perScheme(light, dark);
}

type NamedPalette = readonly [name: string, palette: DeclaredPalette];

function ownPalettesOf(theme: OsechiTheme, merged: OsechiTheme): NamedPalette[] {
  const own: unknown = theme.colors;
  if (!isRecord(own)) return [];
  const palettes = themePalettesOf(merged);
  return Object.entries(own).flatMap(([name, given]) => {
    if (!isGiven(given)) return [];
    const palette = palettes.get(name);
    if (palette === undefined) {
      warnOnceAboutRefused(own, name);
      return [];
    }
    return [[name, palette] as const];
  });
}

const contrastKeys = [
  "white",
  "black",
  "luminanceThreshold",
  "primaryShade",
] as const satisfies readonly (keyof OsechiTheme)[];

function redeclaredPalettesOf(
  theme: OsechiTheme,
  own: readonly NamedPalette[],
  merged: OsechiTheme,
): NamedPalette[] {
  const themePalettes = themePalettesOf(merged);
  const palettes: NamedPalette[] = [...themePalettes];
  if (contrastKeys.some((key) => isGiven(theme[key]))) {
    const library: NamedPalette[] =
      shadePairOf(merged.primaryShade) === undefined
        ? []
        : libraryPalettes
            .filter((name) => !themePalettes.has(name))
            .map((name) => [name, libraryPalette]);
    return [...library, ...palettes];
  }
  const replaced = new Set(own.map(([name]) => name));
  const pointsAtReplaced = (palette: DeclaredPalette | undefined) =>
    palette?.kind === "virtual" && palette.through.some((name) => replaced.has(name));
  const primary = primaryPaletteOf(merged.primaryColor, isPaletteOf(merged)) ?? primaryPalette;
  if (
    isGiven(theme.primaryColor) ||
    replaced.has(primary) ||
    pointsAtReplaced(themePalettes.get(primary))
  ) {
    replaced.add(primaryName);
  }
  return palettes.filter(([name, palette]) => replaced.has(name) || pointsAtReplaced(palette));
}

function paletteTokenDeclarationsOf(
  palettes: readonly NamedPalette[],
  merged: OsechiTheme,
): string[] {
  return palettes.flatMap(([name, palette]) => [
    ...paletteShadesOf(palette).map(
      (value, shade) => `${paletteToken(name, `${shade}`)}:${value};`,
    ),
    `${paletteToken(name, "contrast")}:${paletteContrastOf(name, palette, merged)};`,
  ]);
}

type Placed = readonly [rule: (block: string) => string, declarations: readonly string[]];

const propertiesByExclusion = Map.groupBy(
  paletteDeclarations(primaryName).map(([property]) => property),
  (property) =>
    declaredBesideAPalette
      .filter(([, properties]) => properties.includes(property))
      .map(([className]) => `.${className}`)
      .join(","),
);

function paletteClassRulesOf(
  own: readonly NamedPalette[],
  selector: string,
  primaryShade: unknown,
): Placed[] {
  const filled = new Map(filledShadesOf(primaryShade));
  return own
    .map(([name]) => name)
    .filter((name) => !isPalette(name))
    .flatMap((name) => {
      const declared = new Map(paletteDeclarations(name));
      return [...propertiesByExclusion].map(([excluded, properties]): Placed => [
        (block) =>
          `@scope (${selector}){:where(.${paletteClass(name)}${excluded === "" ? "" : `:not(${excluded})`})${block}}`,
        properties.map(
          (property) => `${property}:${filled.get(property) ?? declared.get(property)};`,
        ),
      ]);
    });
}

const filledShadeKeys = [
  "primaryShade",
  "primaryColor",
  "colors",
] as const satisfies readonly (keyof OsechiTheme)[];

function monochromeShadeRulesOf(
  theme: OsechiTheme,
  own: readonly NamedPalette[],
  merged: OsechiTheme,
  selector: string,
): Placed[] {
  const pair = shadePairOf(merged.primaryShade);
  if (pair === undefined || !filledShadeKeys.some((key) => isGiven(theme[key]))) return [];
  const virtual = [...themePalettesOf(merged)].filter(([, { kind }]) => kind === "virtual");
  const named = [...virtual, ...own].map(([name]) => name);
  return [...new Set([monochromePalette, primaryName, ...named])].map((name): Placed => [
    (block) => `@scope (${selector}){:where(.${paletteClass(name)}:not(.${shadeClass}))${block}}`,
    primaryShadeDeclarationsOf({
      light: isMonochromeIn("light", name, merged) ? defaultPrimaryShade : pair.light,
      dark: isMonochromeIn("dark", name, merged) ? defaultPrimaryShade : pair.dark,
    }),
  ]);
}

const gradientKeys = [
  "defaultGradient",
  "primaryColor",
  "primaryShade",
  "colors",
  "white",
  "black",
] as const satisfies readonly (keyof OsechiTheme)[];

function gradientDeclarationsOf(theme: OsechiTheme, merged: OsechiTheme): string[] {
  if (!gradientKeys.some((key) => isGiven(theme[key]))) return [];
  return Object.entries(gradientOf(merged.defaultGradient, merged))
    .filter(([, value]) => isWritableValue(value))
    .map(([property, value]) => `${property}:${value};`);
}

function defaultRadiusDeclarationsOf(theme: OsechiTheme, merged: OsechiTheme): string[] {
  if (isGiven(merged.radius?.["default"])) return [];
  const inherited = merged.defaultRadius;
  const resizes = typeof inherited === "string" && isGiven(theme.radius?.[inherited]);
  const given = resizes ? inherited : theme.defaultRadius;
  if (!isGiven(given)) return [];
  const written = cssValue({ kind: "length", scale: scaleOfThemeKey.radius }, given, merged);
  return isWritableValue(written) ? [`${defaultRadius.property}:${written};`] : [];
}

function fontSmoothingDeclarationsOf(given: unknown): string[] {
  if (typeof given !== "boolean") return [];
  return fontSmoothing.map(
    ({ token, smoothed }) => `${token}:${given ? smoothed : fontSmoothingOfTheBrowser};`,
  );
}

function tokenDeclarationsOf(theme: OsechiTheme): string[] {
  return themeTokens.flatMap(({ token, of }) => {
    const value = of(theme);
    return isWritableValue(value) ? [`${token}:${value};`] : [];
  });
}

const pageSelectors: readonly string[] = [":root", ":host"];

const noDeclarations = { everyScheme: [], perScheme: [], filledShades: [] } as const;

const mutedOnPress = `--osechic-muted-on-press:${pressedMuted.mix};`;
const mixedInMutedOnPress = ["--osechi-color-muted:", "--osechi-color-text:"];

function mutedOnPressOver(resolved: readonly string[]): string[] {
  return resolved.some((declaration) =>
    mixedInMutedOnPress.some((token) => declaration.startsWith(token)),
  )
    ? [mutedOnPress]
    : [];
}

const defaultDeclarations = {
  everyScheme: [
    ...tokenDefaults.everyScheme,
    ...[defaultRadius.property, luminanceThresholdProperty].map(
      (property) => `${property}:initial;`,
    ),
  ],
  perScheme: [
    ...tokenDefaults.perScheme,
    ...pointersAt(primaryPalette, {}),
    mutedOnPress,
    ...unsetSurfaces,
    ...[
      ...Object.values(blackAndWhite).map(({ token }) => token),
      ...Object.values(gradientProperties),
    ].map((property) => `${property}:initial;`),
  ],
  filledShades: primaryShadeDeclarationsOf(defaultPrimaryShade),
} as const;

const propertyOf = (declaration: string) => declaration.slice(0, declaration.indexOf(":"));

const tokensReadBy = (declaration: string) =>
  Array.from(declaration.matchAll(/var\(\s*(--[^\s,)]+)/gi), ([, token]) => token);

function propertiesThatRead(token: string, declarations: readonly string[]): ReadonlySet<string> {
  const read = new Set([token]);
  const isNew = (declaration: string) =>
    !read.has(propertyOf(declaration)) && tokensReadBy(declaration).some((each) => read.has(each));
  for (let next = declarations.filter(isNew); next.length > 0; next = declarations.filter(isNew)) {
    for (const declaration of next) read.add(propertyOf(declaration));
  }
  return read;
}

type DeclarationsByScheme = Readonly<Record<"everyScheme" | "perScheme", readonly string[]>>;

function rescaledDeclarationsOf(merged: OsechiTheme): DeclarationsByScheme {
  const everyScheme = [
    ...tokenDefaults.everyScheme,
    ...scaleDeclarationsOf(merged, "everyScheme"),
    ...tokenDeclarationsOf(merged),
    ...defaultRadiusDeclarationsOf(merged, merged),
  ];
  const perScheme = [...tokenDefaults.perScheme, ...scaleDeclarationsOf(merged, "perScheme")];
  const rescaled = propertiesThatRead(scaleToken, [...everyScheme, ...perScheme]);
  const isRescaled = (declaration: string) => rescaled.has(propertyOf(declaration));
  return { everyScheme: everyScheme.filter(isRescaled), perScheme: perScheme.filter(isRescaled) };
}

type ThemeStyleSheetOptions = {
  selector: string;
  merged?: OsechiTheme;
  resolved?: readonly string[];
  resetsOuterTheme?: boolean;
};

export function themeStyleSheet(
  given: OsechiTheme,
  {
    selector,
    merged = settled(given),
    resolved = [],
    resetsOuterTheme = false,
  }: ThemeStyleSheetOptions,
): string | undefined {
  warnAboutPrimaryShade(given.primaryShade);
  const theme = settled(given);
  const isPage = pageSelectors.includes(selector);
  const resets = resetsOuterTheme && !isPage;
  const defaults = resets ? defaultDeclarations : noDeclarations;
  const rescales = isScale(theme.scale) && !isPage;
  const rescaled = rescales ? rescaledDeclarationsOf(merged) : noDeclarations;
  const isPaletteName = isPaletteOf(merged);
  const own = ownPalettesOf(theme, merged);
  const redeclared = redeclaredPalettesOf(theme, own, merged);
  const monochrome = monochromeDeclarationsOf(theme, merged);
  const placed: Placed[] = [
    [
      (block) => `:where(${selector})${block}`,
      [
        ...defaults.everyScheme,
        ...rescaled.everyScheme,
        ...scaleDeclarationsOf(theme, "everyScheme"),
        ...tokenDeclarationsOf(theme),
        ...fontSmoothingDeclarationsOf(theme.fontSmoothing),
        ...defaultRadiusDeclarationsOf(theme, merged),
        ...luminanceThresholdDeclarationsOf(theme),
      ],
    ],
    ...(rescales || resets ? Object.entries(tokenDefaults.conditional) : []).map(
      ([condition, declarations]): Placed => [
        (block) => `${condition}{:where(${selector})${block}}`,
        declarations,
      ],
    ),
    [
      (block) => `@scope (${selector}){:where(:scope,[${colorSchemeAttribute}])${block}}`,
      [
        ...defaults.perScheme,
        ...rescaled.perScheme,
        ...scaleDeclarationsOf(theme, "perScheme"),
        ...primaryDeclarationsOf(
          theme,
          merged,
          new Set([
            ...redeclared.map(([name]) => name),
            ...(monochrome.length === 0 ? [] : [monochromePalette]),
          ]),
          isPaletteName,
        ),
        ...blackAndWhiteDeclarationsOf(theme),
        ...surfaceDeclarationsOf(theme.surfaces, merged.surfaces),
        ...monochrome,
        ...paletteTokenDeclarationsOf(redeclared, merged),
        ...gradientDeclarationsOf(theme, merged),
      ],
    ],
    [
      (block) => `@scope (${selector}){:where(.${colorClass}:not(.${shadeClass}))${block}}`,
      [...defaults.filledShades, ...primaryShadeDeclarationsOf(theme.primaryShade)],
    ],
    ...paletteClassRulesOf(own, selector, merged.primaryShade),
    ...monochromeShadeRulesOf(theme, own, merged, selector),
    [
      (block) => `@scope (${selector}){:where(:scope,[${colorSchemeAttribute}])${block}}`,
      [...resolved, ...mutedOnPressOver(resolved)],
    ],
  ];
  const rules = placed.flatMap(([rule, declarations]) =>
    declarations.length === 0 ? [] : [rule(`{${declarations.join("")}}`)],
  );
  if (rules.length === 0 || !isWritable(selector)) return undefined;
  return rules.join("");
}

/** @public */
export function createTheme(theme: OsechiTheme): OsechiTheme {
  return theme;
}
