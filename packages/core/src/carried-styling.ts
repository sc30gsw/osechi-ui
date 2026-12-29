import { isRecord } from "#/src/box-mod.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import type { StyleProps } from "#/src/style-props.ts";
import type { PartAttributes, StylesApiProps } from "#/src/part-props.ts";

type PropsEveryFunctionAccepts = never;

export type StylesApiInput = Pick<
  StylesApiProps<Readonly<Record<string, unknown>>, PropsEveryFunctionAccepts>,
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
  if (!isWrapped(from)) return undefined;
  const given = from.wrappedTheme;
  return isRecord(given) ? given : undefined;
}

export type Carrier<OuterPart extends string> = <OwnPart extends string>(
  parts: CarriedStyling<OwnPart, OuterPart>["parts"],
) => CarriedStyling<OwnPart, OuterPart>;

export function carrierOf(
  component: string,
  from: StylesApiInput,
  theme: () => OsechiTheme,
  { passesUnstyled }: { readonly passesUnstyled: boolean },
): <OwnPart extends string, OuterPart extends string>(
  parts: CarriedStyling<OwnPart, OuterPart>["parts"],
) => CarriedStyling<OwnPart, OuterPart> {
  return (parts) => ({
    component,
    from,
    parts,
    theme,
    passesUnstyled,
  });
}

export function carriedAs(
  carried: CarriedStyling | undefined,
  name: string,
): (CarriedStyling & { readonly as: string }) | undefined {
  const as =
    carried !== undefined && Object.hasOwn(carried.parts, name) ? carried.parts[name] : undefined;
  return carried === undefined || as === undefined ? undefined : { ...carried, as };
}
