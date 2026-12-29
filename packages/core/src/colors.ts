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
  /** A palette gives the shade its `filled` variant paints: 6, or the theme's `primaryShade`. */
  from?: OsechiColor | TextColour;
  to?: OsechiColor | TextColour;
  /** In degrees. */
  deg?: number;
};

type ColorOrAKeyword<Keyword extends string> = [Keyword] extends [never]
  ? { color?: OsechiColor }
  : { color?: Palette | Keyword | (string & {}) };

/** @public */
export type ColorProps<
  Variant extends ColorVariant = ColorVariant,
  Keyword extends string = never,
> = ColorOrAKeyword<Keyword> & {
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
  readonly default: NoInfer<Variant>;
  readonly painted?: () => Readonly<Partial<Record<ColorPropKey, unknown>>>;
  readonly color?: never;
};

export type FilledColorOption = {
  readonly filled: { readonly color: `--${string}`; readonly text?: `--${string}` };
  readonly autoContrast?: () => boolean | undefined;
  readonly orPrimary?: true;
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
const takesTheDefaultPalette = `The component takes the ${defaultPalette} palette`;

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

function classesOf(parsed: ParsedColor | undefined): Omit<Resolved, "mod"> {
  if (parsed === undefined) {
    return { classes: [colorClass, paletteClass(defaultPalette)], properties: {} };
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

function withoutContrast(autoContrast: unknown, theme: OsechiTheme): boolean {
  return (autoContrast ?? theme.autoContrast) === false;
}

export function resolveColor(
  option: ColorOption,
  props: Readonly<Record<string, unknown>>,
  theme: OsechiTheme,
): Resolved {
  const resolved = classesOf(
    parsedOrWarned(props.color, takesTheDefaultPalette, shadeCountsOf(theme)),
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
  const parsed = parsedOrWarned(
    option.color === undefined ? props.color : option.color(),
    option.orPrimary ? takesTheDefaultPalette : "The component writes no colour",
    shadeCountsOf(theme),
  );
  if (parsed === undefined && !option.orPrimary) return nothingResolved;
  const resolved = classesOf(parsed);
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

export function colorResolver(
  option: ColorOption | FilledColorOption,
  props: Readonly<Record<string, unknown>>,
  theme: () => OsechiTheme,
): Resolver {
  if ("filled" in option) {
    return {
      keys: filledKeys,
      resolved: createMemo(() => resolveFilled(option, props, theme())),
    };
  }
  return {
    keys: colorPropKeys,
    resolved: createMemo(() => resolveColor(option, option.painted?.() ?? props, theme())),
  };
}
