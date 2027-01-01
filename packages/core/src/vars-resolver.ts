import { parseColor } from "#/src/color-table.ts";
import type { ColorOption, FilledColorOption } from "#/src/colors.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { type Defaults, filledWith, type WithDefaults } from "#/src/defaults.ts";
import type { ContextOf } from "#/src/part-props.ts";
import { type Painted, paintValues } from "#/src/paint-values.ts";
import { stylePropClassPrefix } from "#/src/style-prop-table.ts";
import { resolveVariables, type VariableSource, givenValues } from "#/src/style-props.ts";
import { shadeCountsOf } from "#/src/theme-palettes.ts";
import type { CustomProperties } from "#/src/styles-api.ts";
import type { Variables } from "#/src/variables.ts";

type RootVariables<Rows, Props, Context> = {
  readonly variables: {
    readonly [Variable in keyof Rows & string]: VariableSource<Props, Context>;
  };
  readonly color?: ColorOption | FilledColorOption;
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

const noRowLeftOut = () => false;

const isNamed = (value: unknown) => value !== undefined && value !== null;

function colorsOf(
  option: ColorOption | FilledColorOption | undefined,
  props: Readonly<Record<string, unknown>>,
  given: Painted,
  theme: OsechiTheme,
): CustomProperties {
  if (option === undefined) return {};
  if ("filled" in option) {
    if (parseColor(props.color, shadeCountsOf(theme)) === undefined && option.orPrimary !== true) {
      return {};
    }
    const { color, text } = option.filled;
    return paintValues(
      { [color]: "solid", ...(text === undefined ? {} : { [text]: "color" }) },
      "filled",
      props,
      theme,
    );
  }
  const painted: Painted = option.painted?.(props as never) ?? props;
  if (option.paints === undefined) return {};
  if (option.paintsWhenGiven === true && !isNamed(given.color) && !isNamed(given.variant)) {
    return {};
  }
  const variant = option.variants.find((each) => each === painted.variant) ?? option.default;
  return paintValues(option.paints, variant, painted, theme);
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
    const { properties } = resolveVariables(rows, values, undefined, noRowLeftOut, theme);
    const own: CustomProperties = {
      ...colorsOf(color, props, given as Painted, theme),
      ...Object.fromEntries(
        Object.keys(rows.rows).flatMap((name) => {
          const value = properties[`--${stylePropClassPrefix}-${name}`];
          return value === undefined ? [] : [[`--${name}`, value]];
        }),
      ),
    };
    return { [part ?? "root"]: own } as { readonly [Name in Part]: CustomProperties };
  };
}
