import { createProjection, merge } from "solid-js";
import { createComponent, type JSX } from "@solidjs/web";
import { isRecord } from "#/src/box-mod.ts";
import { isWrapped, type WrappedTheme, wrappedThemeOf } from "#/src/carried-styling.ts";
import type { ThemeComponent } from "#/src/create-theme.ts";
import { joinedAttributes } from "#/src/part-attributes.ts";
import { isHeadlessLook } from "#/src/headless-look.ts";
import { isGiven } from "#/src/is-given.ts";
import { themeEntryOf } from "#/src/theme-entry.ts";
import type { ControlledProps } from "#/src/part-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import type { Variables } from "#/src/variables.ts";

declare const definedFor: unique symbol;

export type Defaults<P, D> = {
  readonly [definedFor]: { readonly props: P; readonly values: D };
};

type IsUnion<T, U = T> = T extends unknown ? ([U] extends [T] ? false : true) : never;

type OneLiteral<T> = [T] extends [string | number | boolean]
  ? true extends IsUnion<T>
    ? never
    : string extends T
      ? never
      : number extends T
        ? never
        : T
  : never;

export type LiteralValues<D> = { readonly [K in keyof D]-?: OneLiteral<D[K]> };

export type ControlledKey = keyof ControlledProps<unknown>;

export type ElementKey =
  | "avatar"
  | "bottomSection"
  | "bullet"
  | "children"
  | "completedIcon"
  | "progressIcon"
  | "chevron"
  | "cite"
  | "description"
  | "error"
  | "firstIcon"
  | "lastIcon"
  | "nextIcon"
  | "previousIcon"
  | "icon"
  | "label"
  | "leftSection"
  | "legend"
  | "logo"
  | "maxDisplayedValuesContent"
  | "nothingFoundMessage"
  | "offLabel"
  | "onLabel"
  | "opposite"
  | "prefix"
  | "quaternaryText"
  | "rightSection"
  | "secondaryText"
  | "separator"
  | "success"
  | "suffix"
  | "tertiaryText"
  | "thumbChildren"
  | "thumbIcon"
  | "placeholder"
  | "title"
  | "validationError";

const unfilled = {
  value: true,
  defaultValue: true,
  onChange: true,
  avatar: true,
  bottomSection: true,
  bullet: true,
  children: true,
  completedIcon: true,
  progressIcon: true,
  cite: "text",
  description: true,
  error: true,
  firstIcon: true,
  lastIcon: true,
  nextIcon: true,
  previousIcon: true,
  icon: true,
  label: true,
  leftSection: true,
  legend: true,
  logo: true,
  maxDisplayedValuesContent: true,
  nothingFoundMessage: true,
  offLabel: true,
  onLabel: true,
  opposite: true,
  prefix: "text",
  quaternaryText: true,
  rightSection: true,
  secondaryText: true,
  chevron: true,
  separator: "text",
  success: true,
  suffix: "text",
  tertiaryText: true,
  thumbChildren: true,
  thumbIcon: true,
  placeholder: "text",
  title: "text",
  validationError: "text",
} as const satisfies Record<ControlledKey | ElementKey, true | "text">;

type TextKey = {
  [K in keyof typeof unfilled]: (typeof unfilled)[K] extends "text" ? K : never;
}[keyof typeof unfilled];

const isPlainText = (key: string, value: unknown) =>
  Reflect.get(unfilled, key) === "text" && (typeof value === "string" || value === false);

const fillable = (key: string, value: unknown, fillChevron: boolean) =>
  key !== "__proto__" &&
  (!Object.hasOwn(unfilled, key) || (fillChevron && key === "chevron") || isPlainText(key, value));

const fillsChevronMark = Symbol("fillsChevron");

const fillsChevron = (component: object) => Reflect.get(component, fillsChevronMark) === true;

export function markChevronFill(component: object) {
  Object.assign(component, { [fillsChevronMark]: true });
}

type TextChevron<P> = "chevron" extends keyof P
  ? 0 extends 1 & P["chevron"]
    ? unknown
    : JSX.Element extends P["chevron"]
      ? unknown
      : { readonly chevron?: P["chevron"] }
  : unknown;

type PlainText<P> = {
  readonly [K in Extract<keyof P, TextKey>]?: Extract<P[K], string | false | undefined>;
};

export type Fixed<P> = {
  readonly [K in Exclude<keyof P, ControlledKey | ElementKey>]?: P[K];
} & TextChevron<P> &
  PlainText<P>;

type RefusedKey<P> = "defaultValue" extends keyof P
  ? ControlledKey
  : Exclude<ControlledKey, "value">;

type DefaultsFor<P, D> = {
  readonly [K in keyof D]: K extends RefusedKey<P>
    ? never
    : K extends keyof P
      ? OneLiteral<D[K]> & Exclude<P[K], undefined>
      : never;
};

export type Family = readonly {
  readonly component: string;
  readonly props?: readonly string[];
  readonly except?: readonly string[];
}[];

type DefaultsGiven = {
  readonly component: string | undefined;
  readonly family: Family;
  readonly takesUnstyled: boolean;
  readonly values: Readonly<Record<string, unknown>>;
};

function defaultsFrom<P>(
  component: string | Variables | undefined,
  family: Family,
  takesUnstyled: boolean,
) {
  return <const D extends object>(values: D & DefaultsFor<P, D>): Defaults<P, D> => {
    const given: DefaultsGiven = {
      component: typeof component === "object" ? component.component : component,
      family,
      takesUnstyled,
      values,
    };
    return given as unknown as Defaults<P, D>;
  };
}

type Named<P> = "unstyled" extends keyof P
  ? string | Variables
  : "Use defaultsWithoutLook for a component that takes no unstyled.";

export function defaultsOf<P extends object>(component?: Named<P>, family: Family = []) {
  return defaultsFrom<P>(component, family, true);
}

export function defaultsWithoutLook<P extends object>(
  component: "unstyled" extends keyof P ? never : string,
) {
  return defaultsFrom<P>(component, [], false);
}

export type DefaultValues<T> = T extends Defaults<unknown, infer D> ? D : never;

export type WithDefaults<P, D> = Omit<P, keyof D> & {
  [K in keyof D & keyof P]-?: Exclude<P[K], undefined> | D[K];
};

type Layer = Readonly<Record<string, unknown>>;

const givenKeys = (layer: Layer, fillChevron: boolean) =>
  new Set(
    Object.entries(layer).flatMap(([key, value]) =>
      fillable(key, value, fillChevron) && isGiven(value) ? [key] : [],
    ),
  );

function filled(props: object, keys: ReadonlySet<string>, layers: () => readonly Layer[]): object {
  return Object.defineProperties(
    {},
    Object.fromEntries(
      [...keys].map((key) => [
        key,
        {
          enumerable: true,
          configurable: true,
          get: () => [props, ...layers()].map((layer) => Reflect.get(layer, key)).find(isGiven),
        },
      ]),
    ),
  );
}

function beside(own: unknown, outer: WrappedTheme["attributes"]): unknown {
  return isRecord(own) && outer !== undefined ? joinedAttributes(own, outer) : (own ?? outer);
}

export function withDefaults<P extends object, D extends LiteralValues<D>>(
  defaults: Defaults<unknown, D>,
  props: P,
  inherit?: () => Layer,
): WithDefaults<P, D> {
  const inherited = inherit?.();
  const complete = (merged: object) =>
    (inherited === undefined
      ? merged
      : merge(
          merged,
          filled(props, new Set(Object.keys(inherited)), () => [inherited, merged as Layer]),
        )) as WithDefaults<P, D>;
  const { component, family, takesUnstyled, values } = defaults as unknown as DefaultsGiven;
  const fillChevron = component === "Accordion";
  const own = merge(
    props,
    filled(props, new Set(Object.keys(values)), () => [values]),
  );
  if (component === undefined) return complete(own);
  const isWithoutLook = takesUnstyled && isHeadlessLook();
  const theme = useTheme();
  const entryOf = (name: string) => themeEntryOf(theme(), name).defaultProps;
  const familyEntryOf = (member: Family[number]) =>
    Object.fromEntries(
      Object.entries(entryOf(member.component)).filter(
        ([key]) => (member.props?.includes(key) ?? true) && !member.except?.includes(key),
      ),
    );
  const entries = () => [
    entryOf(component),
    ...(isWrapped(props) ? [] : family.map(familyEntryOf)),
  ];
  const outerAttributes = () => wrappedThemeOf(props)?.attributes;
  const themed = () => {
    const given = createProjection(() =>
      Object.fromEntries(
        [...entries(), { attributes: outerAttributes() }].flatMap((entry) =>
          [...givenKeys(entry, fillChevron)].map((key) => [key, true]),
        ),
      ),
    );
    const themedKey = (key: string | symbol): key is string =>
      typeof key === "string" && key in given;
    const read = (key: string) => {
      const given = [props, ...entries(), values]
        .map((layer): unknown => Reflect.get(layer, key))
        .find(isGiven);
      return key === "attributes" ? beside(given, outerAttributes()) : given;
    };
    return new Proxy(
      {},
      {
        has: (_, key) => themedKey(key),
        ownKeys: () => Reflect.ownKeys(given),
        getOwnPropertyDescriptor: (_, key) =>
          themedKey(key)
            ? { configurable: true, enumerable: true, get: () => read(key) }
            : undefined,
        get: (_, key) => (themedKey(key) ? read(key) : undefined),
      },
    );
  };
  return complete(isWithoutLook ? merge(own, themed, { unstyled: true }) : merge(own, themed));
}

export type FixedComponent<P> = ((props: P) => JSX.Element) & {
  extend: (entry: ThemeComponent<P>) => ThemeComponent<P>;
  withProps: (fixed: Fixed<P>) => FixedComponent<P>;
};

/** The component it gives fills each prop the caller leaves `undefined`, `null` or unset with the one fixed here, over a theme's `defaultProps`. It fixes no `value`, `defaultValue` or `onChange`, and no `children`, `leftSection` or `rightSection`, since one element would be one node for every instance. It fixes a `cite`, a `placeholder`, a `prefix`, a `suffix`, a `title` or a `validationError` only as text or `false`. */
export function withProps<P extends object>(
  component: (props: P) => JSX.Element,
): (fixed: Fixed<P>) => FixedComponent<P> {
  const fillChevron = fillsChevron(component);
  return (fixed) => {
    const fixedComponent = (props: P) =>
      createComponent(
        component,
        merge(
          props,
          filled(props, givenKeys(fixed, fillChevron), () => [fixed]),
        ) as P,
      );
    const marked = Object.assign(fixedComponent, {
      extend: extend<P>,
      [fillsChevronMark]: fillChevron,
    });
    return Object.assign(marked, {
      withProps: withProps(marked),
    });
  };
}

export function extend<P>(entry: ThemeComponent<P>): ThemeComponent<P> {
  return entry;
}
