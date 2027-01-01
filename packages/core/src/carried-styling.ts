import { isRecord } from "#/src/box-mod.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import type { StyleProps } from "#/src/style-props.ts";
import type { PartAttributes, StylesApiProps } from "#/src/part-props.ts";

type EveryFunctionAccepts = never;

export type StylesApiInput = Pick<
  StylesApiProps<Readonly<Record<string, unknown>>, EveryFunctionAccepts, EveryFunctionAccepts>,
  "classes" | "styles" | "vars" | "attributes" | "unstyled"
>;

export type WrappedTheme = {
  readonly classes?: unknown;
  readonly styles?: unknown;
  readonly vars?: unknown;
  readonly rootStyleProps?: () => readonly StyleProps[];
  readonly rootAttributes?: PartAttributes;
  readonly attributes?: Readonly<Record<string, unknown>> | undefined;
};

export type CarriedStyling<OwnPart extends string = string, OuterPart extends string = string> = {
  readonly component: string;
  readonly from: StylesApiInput;
  readonly parts: { readonly [Part in OwnPart]?: OuterPart };
  readonly theme: () => OsechiTheme;
  readonly passesUnstyled: boolean;
  readonly outer?: CarriedStyling;
};

export function isWrapped(props: object): props is { readonly wrappedTheme: unknown } {
  return "wrappedTheme" in props;
}

export function handingOnStyleProps(
  styleProps: () => StyleProps,
  root: () => object,
): {
  readonly wrappedTheme: WrappedTheme;
} {
  return {
    get wrappedTheme() {
      return { ...wrappedThemeOf(root()), rootStyleProps: () => [styleProps()] };
    },
  };
}

export function wrappedThemeOf(from: object): WrappedTheme | undefined {
  const given: unknown = Reflect.get(from, "wrappedTheme");
  return isRecord(given) ? given : undefined;
}

export type Carrier<OuterPart extends string> = <OwnPart extends string>(
  parts: CarriedStyling<OwnPart, OuterPart>["parts"],
) => CarriedStyling<OwnPart>;

type CarrierOptions<OuterPart extends string> = {
  readonly passesUnstyled: boolean;
  readonly outer?: Carrier<OuterPart>;
};

export function carrierOf<OuterPart extends string>(
  component: string,
  from: StylesApiInput,
  theme: () => OsechiTheme,
  { passesUnstyled, outer }: CarrierOptions<OuterPart>,
): Carrier<OuterPart> {
  return (parts) => ({ component, from, parts, theme, passesUnstyled, outer: outer?.(parts) });
}

export type CarriedAs = CarriedStyling & { readonly as: string };

function chainOf(carried: CarriedStyling | undefined): readonly CarriedStyling[] {
  return carried === undefined ? [] : [...chainOf(carried.outer), carried];
}

export function carriersOf(
  carried: CarriedStyling | undefined,
  name: string,
): readonly CarriedAs[] {
  return chainOf(carried).flatMap((each) => {
    const as = Object.hasOwn(each.parts, name) ? each.parts[name] : undefined;
    return as === undefined ? [] : [{ ...each, as }];
  });
}

export function carriedUnstyled(carried: CarriedStyling | undefined): boolean | undefined {
  return (
    carried && (carriedUnstyled(carried.outer) || (carried.passesUnstyled && carried.from.unstyled))
  );
}
