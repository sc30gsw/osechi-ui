import { parseColor } from "#/src/color-table.ts";
import type { ColorOption, FilledColorOption } from "#/src/colors.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { type Defaults, filledWith, type WithDefaults } from "#/src/defaults.ts";
import type { ContextOf } from "#/src/part-props.ts";
import { isGiven } from "#/src/is-given.ts";
import { type Painted, type Paints, paintValues } from "#/src/paint-values.ts";
import { baseVariables, type VariableSource, givenValues } from "#/src/style-props.ts";
import { shadeCountsOf } from "#/src/theme-palettes.ts";
import type { CustomProperties } from "#/src/styles-api.ts";
import type { Variables } from "#/src/variables.ts";

type PaintedColor =
  | (ColorOption & { readonly paints: Paints })
  | Omit<FilledColorOption, "color" | "autoContrast">;

type RootVariables<Rows, Props, Context> = {
  readonly variables: {
    readonly [Variable in keyof Rows & string]: VariableSource<Props, Context>;
  };
  readonly color?: PaintedColor;
};

export function rootVariablesOf<
  Rows extends Variables["rows"],
  P,
  D,
  const Given extends RootVariables<Rows, WithDefaults<P, D>, ContextOf<P>>,
>(_rows: Variables<Rows>, _defaults: Defaults<P, D>, given: Given): Given {
  return given;
}

export type VarsResolver<Props, Context = undefined, Part extends string = "root"> = (
  theme: OsechiTheme,
  props: Props,
  context: Context,
) => { readonly [Name in Part]: CustomProperties };

function colorsOf(
  option: PaintedColor | undefined,
  props: Readonly<Record<string, unknown>>,
  given: Painted,
  theme: OsechiTheme,
): CustomProperties {
  if (option === undefined) return {};
  if ("filled" in option) {
    const isAColor = parseColor(props.color, shadeCountsOf(theme)) !== undefined;
    const otherwise = option.orPalette?.(props as never);
    if (!isAColor && otherwise === undefined && option.orPrimary !== true) return {};
    const { color, text } = option.filled;
    return paintValues(
      { [color]: "solid", ...(text === undefined ? {} : { [text]: "color" }) },
      "filled",
      isAColor || otherwise === undefined ? props : { ...props, color: otherwise },
      theme,
    );
  }
  const painted: Painted = option.painted?.(props as never) ?? props;
  if (option.paintsWhenGiven === true && !isGiven(given.color) && !isGiven(given.variant)) {
    return {};
  }
  const variant = option.variants.find((each) => each === painted.variant) ?? option.default;
  return variant === undefined ? {} : paintValues(option.paints, variant, painted, theme);
}

export function varsResolverOf<
  Rows extends Variables["rows"],
  P,
  D,
  const Part extends string = "root",
>(
  rows: Variables<Rows>,
  defaults: Defaults<P, D>,
  { variables, color }: RootVariables<Rows, WithDefaults<P, D>, ContextOf<P>>,
  part?: Part,
): VarsResolver<P, ContextOf<P>, Part> {
  return (theme, given, context) => {
    const props = filledWith(defaults, given);
    const values = givenValues(variables, props, theme, () => context);
    const own: CustomProperties = {
      ...colorsOf(color, props, given as Painted, theme),
      ...baseVariables(rows, values, theme),
    };
    return { [part ?? "root"]: own } as { readonly [Name in Part]: CustomProperties };
  };
}
