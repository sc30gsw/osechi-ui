import type { OsechiTheme } from "#/src/create-theme.ts";
import { breakpointWidths } from "#/src/style-prop-table.ts";
import type { ScaleKey } from "#/src/style-props.ts";
import { scaleOfThemeKey, type ThemeKey } from "#/src/theme-scales.ts";
import { tokenDefaults } from "#/src/token-defaults.ts";

const values = new Map(
  [...tokenDefaults.everyScheme, ...tokenDefaults.perScheme].map((declaration) => {
    const colon = declaration.indexOf(":");
    return [declaration.slice(0, colon), declaration.slice(colon + 1, -1)] as const;
  }),
);

function valueOf(token: string): string {
  return values.get(`--osechi-${token}`) ?? "";
}

type Sizes<Key extends ThemeKey> = Readonly<
  Record<ScaleKey<(typeof scaleOfThemeKey)[Key]>, string>
>;

/**
 * A theme whose sizes, shadows, breakpoints and fonts are all given.
 *
 * @public
 */
export type OsechiDefaultTheme = OsechiTheme & { readonly [Key in ThemeKey]: Sizes<Key> } & {
  readonly breakpoints: Readonly<Record<keyof typeof breakpointWidths, string>>;
  readonly fontFamily: string;
  readonly fontFamilyMonospace: string;
  readonly fontWeights: {
    readonly regular: string;
    readonly medium: string;
    readonly bold: string;
  };
  readonly headings: {
    readonly fontFamily: string;
    readonly fontWeight: string;
    readonly textWrap: string;
  };
  readonly scale: number;
};

function sizesOf<Key extends ThemeKey>(key: Key): Sizes<Key> {
  const start = `--osechi-${scaleOfThemeKey[key]}-`;
  return Object.fromEntries(
    [...values].flatMap(([token, value]) =>
      token.startsWith(start) ? [[token.slice(start.length), value]] : [],
    ),
  ) as Sizes<Key>;
}

/**
 * The library's own sizes, shadows, fonts and breakpoints, as a theme. `mergeThemes(defaultTheme, theme)` gives an app's theme with each of them filled in, to read outside a component too. The heading sizes are `h1` to `h6` of `fontSizes` and `lineHeights`. A length in rem holds the theme's `scale`, which `px` leaves out. It names no palette: read a colour with `getThemeColor`.
 *
 * @public
 */
export const defaultTheme: OsechiDefaultTheme = {
  spacing: sizesOf("spacing"),
  radius: sizesOf("radius"),
  fontSizes: sizesOf("fontSizes"),
  lineHeights: sizesOf("lineHeights"),
  shadows: sizesOf("shadows"),
  breakpoints: { ...breakpointWidths },
  fontFamily: valueOf("font-family"),
  fontFamilyMonospace: valueOf("font-family-monospace"),
  fontWeights: {
    regular: valueOf("font-weight-regular"),
    medium: valueOf("font-weight-medium"),
    bold: valueOf("font-weight-bold"),
  },
  headings: {
    fontFamily: valueOf("font-family-headings"),
    fontWeight: valueOf("font-weight-headings"),
    textWrap: "wrap",
  },
  scale: 1,
  cursorType: "pointer",
  disabledOpacity: Number(valueOf("disabled-opacity")),
  focusRing: "auto",
};
