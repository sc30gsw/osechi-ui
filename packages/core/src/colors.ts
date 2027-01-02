import {
  type LibraryPalette,
  colorClass,
  colorProperty,
  type ColorVariant,
  customColorClass,
  type Palette,
  paletteClass,
  type ParsedColor,
  parseColor,
  primaryName,
  type Shade,
  shadeClass,
  type ShadeCountOf,
  shadeProperty,
  type TextColour,
  variantAttribute,
  whiteTextClass,
} from "#/src/color-table.ts";
import type { Paints } from "#/src/paint-values.ts";
import { gradientOf } from "#/src/color-functions.ts";
import { createMemo } from "solid-js";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { shadeCountsOf } from "#/src/theme-palettes.ts";
import type { CssColorFunction, CssColorKeyword, HexDigit } from "#/src/css-colors.ts";
import { shown, warnInTheBrowserDuringDevelopment } from "#/src/development-warning.ts";
import type { Resolved, Resolver } from "#/src/style-props.ts";

type ShadeOf = {
  [Name in Palette]: Name extends LibraryPalette
    ? `${Name}.${Shade}`
    : `${Name}.${number | "contrast"}`;
};

/** @public */
export type OsechiColor =
  | Palette
  | ShadeOf[Palette]
  | CssColorKeyword
  | `#${HexDigit}${HexDigit}${HexDigit}${string}`
  | `${CssColorFunction}(${string})`;

/** @public */
export type OsechiGradient = {
  /** A palette gives the shade its `filled` variant paints: 6, or the theme's `primaryShade`, which the library's `monochrome` does not follow. */
  from?: OsechiColor | TextColour;
  to?: OsechiColor | TextColour;
  /** In degrees. */
  deg?: number;
};

/** @public */
export type ColorProps<Variant extends ColorVariant = ColorVariant> = {
  color?: OsechiColor;
  variant?: Variant;
  /** The theme's `autoContrast` unless given. On, the text on a solid colour is the one that meets its contrast: a palette's own text, or black or white for a shade or any other colour. `false` makes it the theme's white. */
  autoContrast?: boolean;
} & ("gradient" extends Variant
  ? {
      /** The `gradient` variant's colours and angle. */
      gradient?: OsechiGradient;
    }
  : {});

export type ColorOption<Variant extends ColorVariant = ColorVariant> = {
  readonly variants: readonly Variant[];
  readonly default?: NoInfer<Variant>;
  readonly painted?: (props: never) => Readonly<Partial<Record<ColorPropKey, unknown>>>;
  readonly color?: never;
  readonly paints?: Paints;
  readonly paintsWhenGiven?: true;
};

export type FilledColorOption = {
  readonly filled: { readonly color: `--${string}`; readonly text?: `--${string}` };
  readonly autoContrast?: () => boolean | undefined;
  readonly orPrimary?: true;
  readonly orPalette?: (props: never) => Palette;
  readonly color?: () => unknown;
};

export type ColorPropKey = keyof ColorProps;

const colorProps = {
  color: true,
  variant: true,
  autoContrast: true,
  gradient: true,
} satisfies Record<ColorPropKey, true>;

function isColorPropKey(name: PropertyKey): name is ColorPropKey {
  return Object.hasOwn(colorProps, name);
}

export const colorPropKeys = Object.keys(colorProps).filter(isColorPropKey);

const defaultPalette = primaryName satisfies Palette;
const takesThePalette = (palette: Palette) => `The component takes the ${palette} palette`;

function parsedOrWarned(
  color: unknown,
  instead: string,
  shadeCountOf: ShadeCountOf,
): ParsedColor | undefined {
  const parsed = parseColor(color, shadeCountOf);
  if (parsed === undefined && color !== undefined) {
    warnInTheBrowserDuringDevelopment(
      () =>
        `color=${shown(color)} is neither a palette, a palette's shade such as "red.6", nor a CSS colour. ${instead}.`,
    );
  }
  return parsed;
}

function classesOf(
  parsed: ParsedColor | undefined,
  otherwise: Palette = defaultPalette,
): Omit<Resolved, "mod"> {
  if (parsed === undefined) {
    return { classes: [colorClass, paletteClass(otherwise)], properties: {} };
  }
  if (parsed.kind === "palette") {
    return { classes: [colorClass, paletteClass(parsed.palette)], properties: {} };
  }
  return {
    classes:
      parsed.kind === "shade"
        ? [colorClass, paletteClass(parsed.palette), shadeClass]
        : [colorClass, shadeClass, customColorClass],
    properties: { [colorProperty]: parsed.value },
  };
}

export function withoutContrast(autoContrast: unknown, theme: OsechiTheme): boolean {
  return (autoContrast ?? theme.autoContrast) === false;
}

export function resolveColor(
  option: ColorOption,
  props: Readonly<Record<string, unknown>>,
  theme: OsechiTheme,
): Resolved {
  const resolved = classesOf(
    parsedOrWarned(props.color, takesThePalette(defaultPalette), shadeCountsOf(theme)),
  );
  return {
    classes: withoutContrast(props.autoContrast, theme)
      ? [...resolved.classes, whiteTextClass]
      : resolved.classes,
    properties: { ...resolved.properties, ...gradientOf(props.gradient, theme) },
    mod: {
      [variantAttribute]:
        option.variants.find((variant) => variant === props.variant) ?? option.default,
    },
  };
}

const filledKeys = ["color", "autoContrast"] as const satisfies readonly ColorPropKey[];

export type FilledColorKey = (typeof filledKeys)[number];

const nothingResolved: Resolved = { classes: [], properties: {}, mod: {} };

function resolveFilled(
  option: FilledColorOption,
  props: Readonly<Record<string, unknown>>,
  theme: OsechiTheme,
): Resolved {
  const otherwise =
    option.orPalette?.(props as never) ?? (option.orPrimary ? defaultPalette : undefined);
  const parsed = parsedOrWarned(
    option.color === undefined ? props.color : option.color(),
    otherwise === undefined ? "The component writes no colour" : takesThePalette(otherwise),
    shadeCountsOf(theme),
  );
  if (parsed === undefined && otherwise === undefined) return nothingResolved;
  const resolved = classesOf(parsed, otherwise);
  const autoContrast =
    option.autoContrast === undefined ? props.autoContrast : option.autoContrast();
  const classes = withoutContrast(autoContrast, theme)
    ? [...resolved.classes, whiteTextClass]
    : resolved.classes;
  if (parsed === undefined) return { classes, properties: {}, mod: {} };
  const { color, text } = option.filled;
  return {
    classes,
    properties: {
      ...resolved.properties,
      [color]: `var(${shadeProperty("filled")})`,
      ...(text === undefined ? {} : { [text]: `var(${shadeProperty("contrast")})` }),
    },
    mod: {},
  };
}

function resolveColorOption(
  option: ColorOption | FilledColorOption,
  props: Readonly<Record<string, unknown>>,
  theme: OsechiTheme,
): Resolved {
  return "filled" in option
    ? resolveFilled(option, props, theme)
    : resolveColor(option, option.painted?.(props as never) ?? props, theme);
}

export function colorResolver(
  option: ColorOption | FilledColorOption,
  props: Readonly<Record<string, unknown>>,
  theme: () => OsechiTheme,
): Resolver {
  return {
    keys: "filled" in option ? filledKeys : colorPropKeys,
    resolved: createMemo(() => resolveColorOption(option, props, theme())),
  };
}
