import {
  colorClass,
  colorProperty,
  type ColorVariant,
  customColorClass,
  gradientProperties,
  type Palette,
  paletteClass,
  paletteToken,
  type ParsedColor,
  parseColor,
  primaryName,
  type Shade,
  shadeClass,
  shadeProperty,
  solidShade,
  variantAttribute,
  whiteTextClass,
} from "#/src/color-table.ts";
import { createMemo } from "solid-js";
import { isRecord } from "#/src/box-mod.ts";
import type { CssColorFunction, CssColorKeyword, HexDigit } from "#/src/css-colors.ts";
import { warnInTheBrowserDuringDevelopment } from "#/src/development-warning.ts";
import type { Resolved, Resolver } from "#/src/style-props.ts";

export type OsechiColor =
  | Palette
  | `${Palette}.${Shade}`
  | CssColorKeyword
  | `#${HexDigit}${HexDigit}${HexDigit}${string}`
  | `${CssColorFunction}(${string})`;

export type OsechiGradient = {
  /** A palette gives its solid shade. */
  from?: OsechiColor;
  to?: OsechiColor;
  /** In degrees. */
  deg?: number;
};

export type ColorProps<Variant extends ColorVariant = ColorVariant> = {
  color?: OsechiColor;
  variant?: Variant;
  /** On unless `false`: the text on a solid colour is the one that meets its contrast, a palette's own text or black or white for a shade or any other colour; `false` makes it white. */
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
};

/** A component that paints with one solid colour and writes no variant: the colour's filled shade, and the text on it, go into the custom properties it names, only when `color` is given. */
export type FilledColorOption = {
  readonly filled: { readonly color: `--${string}`; readonly text?: `--${string}` };
  readonly autoContrast?: () => boolean | undefined;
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

function parsedOrWarned(color: unknown, instead: string): ParsedColor | undefined {
  const parsed = parseColor(color);
  if (parsed === undefined && color !== undefined) {
    warnInTheBrowserDuringDevelopment(
      () =>
        `color=${JSON.stringify(color)} is neither a palette, a palette's shade such as "red.6", nor a CSS colour, so ${instead}.`,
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

function stopOf(given: unknown): string | undefined {
  const parsed = parseColor(given);
  if (parsed?.kind === "palette") return `var(${paletteToken(parsed.palette, solidShade)})`;
  return parsed?.value;
}

export function gradientOf(given: unknown): Record<string, string> {
  if (!isRecord(given)) return {};
  const { from, to, deg } = given;
  return Object.fromEntries(
    [
      [gradientProperties.from, stopOf(from)],
      [gradientProperties.to, stopOf(to)],
      [gradientProperties.deg, Number.isFinite(deg) ? `${String(deg)}deg` : undefined],
    ].filter((entry): entry is [string, string] => entry[1] !== undefined),
  );
}

export function resolveColor(
  option: ColorOption,
  props: Readonly<Record<string, unknown>>,
): Resolved {
  const resolved = classesOf(
    parsedOrWarned(props.color, `the component takes the ${defaultPalette} palette`),
  );
  return {
    classes:
      props.autoContrast === false ? [...resolved.classes, whiteTextClass] : resolved.classes,
    properties: { ...resolved.properties, ...gradientOf(props.gradient) },
    mod: {
      [variantAttribute]:
        option.variants.find((variant) => variant === props.variant) ?? option.default,
    },
  };
}

const filledKeys = ["color", "autoContrast"] as const satisfies readonly ColorPropKey[];

const nothingResolved: Resolved = { classes: [], properties: {}, mod: {} };

export function resolveFilled(
  option: FilledColorOption,
  props: Readonly<Record<string, unknown>>,
): Resolved {
  const parsed = parsedOrWarned(props.color, "the component writes no colour");
  if (parsed === undefined) return nothingResolved;
  const resolved = classesOf(parsed);
  const { color, text } = option.filled;
  const autoContrast =
    option.autoContrast === undefined ? props.autoContrast : option.autoContrast();
  return {
    classes: autoContrast === false ? [...resolved.classes, whiteTextClass] : resolved.classes,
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
): Resolver {
  if ("filled" in option) {
    return { keys: filledKeys, resolved: createMemo(() => resolveFilled(option, props)) };
  }
  return { keys: colorPropKeys, resolved: createMemo(() => resolveColor(option, props)) };
}
