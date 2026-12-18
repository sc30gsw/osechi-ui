import { createProjection, merge, omit } from "solid-js";
import { ChildProperties, createComponent, isServer, type JSX } from "@solidjs/web";
import { type BoxMod, boxAttributes, isAttributeName, isRecord } from "#/src/box-mod.ts";
import {
  type ColorOption,
  type ColorPropKey,
  colorResolver,
  type FilledColorKey,
  type FilledColorOption,
} from "#/src/colors.ts";
import { stableClass } from "#/src/stable-class.ts";
import { type Variables } from "#/src/variables.ts";
import {
  isGiven,
  type OsechiTheme,
  type ThemeComponent,
  type ThemeEntry,
  themeEntryOf,
} from "#/src/create-theme.ts";
import {
  type ControlledProps,
  type HandledKey,
  handledKeys,
  isPassedToAComponentRoot,
  type OwnableKey,
  type PartAttributes,
  type StylesApiProps,
  type Styling,
} from "#/src/part-props.ts";
import {
  classesOf,
  inOrder,
  mergedStyle,
  objectStyleOf,
  partsOf,
  type Style,
  styleOf,
  stylesOf,
  varsOf,
  withConsumerStyle,
} from "#/src/styles-api.ts";
import { useTheme } from "#/src/theme-context.ts";
import type { ContainerQueries, Used } from "#/src/query-container.ts";
import {
  type VariableSource,
  type Resolver,
  type StyleProps,
  stylePropResolver,
  variablesResolver,
} from "#/src/style-props.ts";

export type { ControlledProps, ElementProps, PolymorphicProps } from "#/src/part-props.ts";

export const rootPart = "root";

export type CompiledPart = Readonly<Record<string, unknown>>;

function compiledClass(style: CompiledPart): string {
  return Object.entries(style)
    .filter(([key, value]) => key !== "$$css" && typeof value === "string")
    .map(([, value]) => value)
    .join(" ");
}

const handled = new Set<PropertyKey>(handledKeys);

const unwritable = (key: PropertyKey) => typeof key === "string" && !isAttributeName(key);

const asciiLowercase = (name: string) => name.replace(/[A-Z]+/g, (upper) => upper.toLowerCase());

const ariaKey = /^aria-/i;

const ariaName = (key: string) => (ariaKey.test(key) ? asciiLowercase(key) : key);

const ariaValue = <Value>(key: string, value: Value): Value | string =>
  typeof value === "boolean" && ariaKey.test(key) ? String(value) : value;

type Part = {
  readonly class: JSX.ClassValue;
  readonly style: Style | undefined;
};

type Compiled = Record<typeof rootPart, CompiledPart> & Readonly<Record<string, CompiledPart>>;

type RootProps<Props, KeptOffRoot extends keyof Props> = Omit<Props, HandledKey | KeptOffRoot> &
  Part;

type OtherPart<Styles> = Exclude<keyof Styles, typeof rootPart> & string;

type CarriedPartOf<Props, Styles> = Props extends { readonly attributes?: infer Given }
  ? Exclude<keyof NonNullable<Given>, keyof Styles> & string
  : never;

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
  | "bottomSection"
  | "children"
  | "chevron"
  | "description"
  | "error"
  | "icon"
  | "label"
  | "leftSection"
  | "rightSection"
  | "success";

const unfilled = {
  value: true,
  defaultValue: true,
  onChange: true,
  bottomSection: true,
  children: true,
  description: true,
  error: true,
  icon: true,
  label: true,
  leftSection: true,
  rightSection: true,
  chevron: true,
  success: true,
} satisfies Record<ControlledKey | ElementKey, true>;

const fillable = (key: string) => key !== "__proto__" && !Object.hasOwn(unfilled, key);

export type Fixed<P> = { readonly [K in Exclude<keyof P, ControlledKey | ElementKey>]?: P[K] };

type DefaultsFor<P, D> = {
  readonly [K in keyof D]: K extends ControlledKey
    ? never
    : K extends keyof P
      ? OneLiteral<D[K]> & Exclude<P[K], undefined>
      : never;
};

type DefaultsGiven = {
  readonly component: string | undefined;
  readonly values: Readonly<Record<string, unknown>>;
};

export function defaultsOf<P extends object>(component?: string | Variables) {
  return <const D extends object>(values: D & DefaultsFor<P, D>): Defaults<P, D> => {
    const given: DefaultsGiven = {
      component: typeof component === "object" ? component.component : component,
      values,
    };
    return given as unknown as Defaults<P, D>;
  };
}

export type DefaultValues<T> = T extends Defaults<unknown, infer D> ? D : never;

export type WithDefaults<P, D> = Omit<P, keyof D> & {
  [K in keyof D & keyof P]-?: Exclude<P[K], undefined> | D[K];
};

type Layer = Readonly<Record<string, unknown>>;

const givenKeys = (layer: Layer) =>
  new Set(
    Object.entries(layer).flatMap(([key, value]) => (fillable(key) && isGiven(value) ? [key] : [])),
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

export function withDefaults<P extends object, D extends LiteralValues<D>>(
  defaults: Defaults<unknown, D>,
  props: P,
): WithDefaults<P, D> {
  const { component, values } = defaults as unknown as DefaultsGiven;
  const own = merge(
    props,
    filled(props, givenKeys(values), () => [values]),
  );
  if (component === undefined) return own as WithDefaults<P, D>;
  const theme = useTheme();
  const entry = () => themeEntryOf(theme(), component).defaultProps;
  const themed = () => {
    const given = createProjection(() =>
      Object.fromEntries([...givenKeys(entry())].map((key) => [key, true])),
    );
    const themedKey = (key: string | symbol): key is string =>
      typeof key === "string" && key in given;
    const read = (key: string) =>
      [props, entry(), values].map((layer) => Reflect.get(layer, key)).find(isGiven);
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
  return merge(own, themed) as WithDefaults<P, D>;
}

export type FixedComponent<P> = ((props: P) => JSX.Element) & {
  extend: (entry: ThemeComponent<P>) => ThemeComponent<P>;
  withProps: (fixed: Fixed<P>) => FixedComponent<P>;
};

/** The component it gives fills each prop the caller leaves `undefined`, `null` or unset with the one fixed here, over a theme's `defaultProps`. It fixes no `value`, `defaultValue` or `onChange`, and no `children`, `leftSection` or `rightSection`, since one element would be one node for every instance. */
export function withProps<P extends object>(
  component: (props: P) => JSX.Element,
): (fixed: Fixed<P>) => FixedComponent<P> {
  return (fixed) => {
    const fixedComponent = (props: P) =>
      createComponent(
        component,
        merge(
          props,
          filled(props, givenKeys(fixed), () => [fixed]),
        ) as P,
      );
    return Object.assign(fixedComponent, {
      extend: extend<P>,
      withProps: withProps(fixedComponent),
    });
  };
}

export function extend<P>(entry: ThemeComponent<P>): ThemeComponent<P> {
  return entry;
}

type PropsEveryFunctionAccepts = never;

type StylesApiInput = Pick<
  StylesApiProps<Readonly<Record<string, unknown>>, PropsEveryFunctionAccepts>,
  "classes" | "styles" | "vars" | "attributes" | "unstyled"
>;

export type CarriedStyling<OwnPart extends string = string, OuterPart extends string = string> = {
  readonly component: string;
  readonly from: StylesApiInput;
  readonly parts: { readonly [Part in OwnPart]?: OuterPart };
  readonly theme: () => OsechiTheme;
  readonly passesUnstyled: boolean;
};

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
  return (parts) => ({ component, from, parts, theme, passesUnstyled });
}

type VariablesOption<Of, Props> = [Of] extends [Variables<infer Rows>]
  ? { readonly variables: { readonly [Variable in keyof Rows & string]: VariableSource<Props> } }
  : { readonly variables?: never };

type OwnKey<Props> = Exclude<keyof Props, HandledKey | "ref" | `data-${string}` | `on${string}`>;

type OwnGiven<Options> = Options extends { readonly own?: infer Given } ? Given : never;

export type OwnOnly<Options, Props> = {
  readonly own?: {
    readonly [Key in keyof OwnGiven<Options>]: Key extends OwnKey<Props> ? Props[Key] : never;
  };
};

export type PartsOptions<Of, Props, Styles = object> = VariablesOption<Of, Props> & {
  readonly keep?: readonly (keyof Props & string)[];
  readonly own?: { readonly [Key in OwnKey<Props>]?: Props[Key] };
  readonly owns?: (key: PropertyKey) => boolean;
  readonly mod?: () => BoxMod;
  readonly color?: ColorOption | FilledColorOption;
  readonly queries?: () => ContainerQueries | undefined;
  readonly report?: (used: () => readonly Used[]) => void;
  readonly carried?: CarriedStyling;
  readonly sdkWritesStyle?: boolean;
  readonly hiddenByStyle?: () => boolean;
  readonly keptStyle?: () => JSX.CSSProperties;
  readonly attributesOf?: {
    readonly [Name in Exclude<keyof Styles, "root">]?: () => PartAttributes | undefined;
  };
  readonly control?: OtherPart<Styles>;
  readonly forwards?: CarriedPartOf<Props, Styles>;
  readonly fallback?: {
    readonly [Name in Extract<OwnKey<Props>, Lowercase<`aria-${string}`>>]?: () => Props[Name];
  };
  readonly wraps?: readonly string[];
};

type VariablesKept<Options> = Options extends { variables: infer Sources }
  ? Extract<Sources[keyof Sources], string>
  : never;

type KeptBy<Options> =
  | (Options extends { keep: readonly (infer Kept)[] } ? Kept : never)
  | VariablesKept<Options>
  | (Options extends { color: ColorOption } ? ColorPropKey : never)
  | (Options extends { color: FilledColorOption } ? FilledColorKey : never);

type ForwardedOf<Options> = Options extends { readonly forwards?: infer Forwarded }
  ? Extract<Forwarded, string>
  : never;

type NoFallbackBeside<Options> = [ForwardedOf<Options>] extends [never]
  ? unknown
  : { readonly fallback?: never };

type ControlOf<Options> = Options extends { readonly control: infer Control extends string }
  ? Control
  : never;

type TakenWith<Options, Props> = Options extends { color: ColorOption<infer Variant> }
  ? Props & { readonly variant?: Variant }
  : Options extends { color: FilledColorOption }
    ? Props & { readonly gradient?: never }
    : Props & {
        readonly [Key in Exclude<ColorPropKey, "variant" | VariablesKept<Options>>]?: never;
      };

type Parts<
  Styles,
  Props,
  KeptOffRoot extends keyof Props,
  Control extends string = never,
  Forwarded extends string = never,
> = [Control | Forwarded] extends [never]
  ? {
      root: RootProps<Props, KeptOffRoot>;
      part: (name: OtherPart<Styles>) => Part;
    }
  : {
      root: Part;
      part: <Name extends OtherPart<Styles> | Control | Forwarded>(
        name: Name,
      ) => Name extends Control
        ? RootProps<Props, KeptOffRoot>
        : Name extends Forwarded
          ? Omit<Props, HandledKey | KeptOffRoot>
          : Part;
    };

type PartsInput = StylesApiProps<Compiled, object> &
  StyleProps &
  Styling & { component?: unknown } & Record<string, unknown>;

type Source = {
  readonly styling: () => Pick<ThemeEntry, "classes" | "styles" | "vars">;
  readonly props: object;
  readonly part: string;
  readonly theme: () => OsechiTheme;
};

function themeSource(
  component: string,
  part: string,
  props: object,
  theme: () => OsechiTheme,
): Source {
  return { styling: () => themeEntryOf(theme(), component), props, part, theme };
}

function givenSource(
  given: Pick<ThemeEntry, "classes" | "styles" | "vars">,
  part: string,
  theme: () => OsechiTheme,
): Source {
  return { styling: () => given, props: given, part, theme };
}

function givenClass({ styling, props, part, theme }: Source): JSX.ClassValue {
  return classesOf(styling().classes, theme(), props)[part];
}

function givenStyle({ styling, props, part, theme }: Source): JSX.CSSProperties {
  const given = styling();
  return {
    ...stylesOf(partsOf(given.styles, theme(), props)[part]),
    ...varsOf(given.vars, theme(), props)[part],
  };
}

function isResolver(resolver: Resolver | undefined): resolver is Resolver {
  return resolver !== undefined;
}

function displayedNone(given: Style | undefined): Style | undefined {
  return mergedStyle([given, { display: "none" }]);
}

function forwardedPartOf(
  component: string,
  options: { readonly forwards?: string; readonly fallback?: object } | undefined,
  forwarded: () => object,
): Part | undefined {
  if (options?.forwards === undefined) return undefined;
  if (options.fallback !== undefined) {
    throw new Error(
      `${component}: a part that is forwarded to another component takes no fallback; that component writes its own attributes.`,
    );
  }
  return forwarded() as Part;
}

const isWritten = (value: unknown) =>
  typeof value === "string" || typeof value === "number" || typeof value === "boolean";

const writtenAsAProperty = (key: string) =>
  ChildProperties.has(key) || key === "ref" || key.startsWith("prop:") || /^on[A-Z]/.test(key);

function keptOver(
  under: object,
  kept: object,
  converted: (key: PropertyKey) => boolean,
  fallsBack: (key: PropertyKey) => boolean,
): object {
  const written = (key: string, name: string): unknown =>
    (converted(key) ? givenUnder(kept, name) : Reflect.get(kept, key)) ?? Reflect.get(under, name);
  return merge(
    under,
    () =>
      Object.defineProperties(
        {},
        Object.fromEntries(
          Object.keys(kept)
            .filter(fallsBack)
            .map((key) => {
              const name = converted(key) ? ariaName(key) : key;
              return [
                name,
                { enumerable: true, configurable: true, get: () => written(key, name) },
              ];
            }),
        ),
      ),
    omit(kept, fallsBack),
  );
}

export function givenUnder(from: unknown, name: string): unknown {
  if (!isRecord(from)) return undefined;
  const key = Object.keys(from).findLast(
    (given) => ariaName(given) === name && isWritten(from[given]),
  );
  return key === undefined ? undefined : ariaValue(key, from[key]);
}

function withFallback(given: Part, fallback: readonly [string, () => unknown][]): Part {
  if (fallback.length === 0) return given;
  return merge(
    given,
    Object.defineProperties(
      {},
      Object.fromEntries(
        fallback.map(([key, make]) => [
          key,
          {
            enumerable: true,
            configurable: true,
            get: () => {
              const value: unknown = Reflect.get(given, key);
              return isWritten(value) ? value : make();
            },
          },
        ]),
      ),
    ),
  );
}

function dataOf(attributes: PartAttributes): PartAttributes {
  return Object.fromEntries(Object.entries(attributes).filter(([key]) => key.startsWith("data-")));
}

type RootData = {
  readonly wraps: boolean;
  readonly wrapsAComponent: () => boolean;
  readonly mods: () => PartAttributes;
  readonly carried: () => PartAttributes;
  readonly given: () => PartAttributes;
};

function rootDataSources(data: RootData): object[] {
  if (data.wraps) {
    return [
      {
        get mod() {
          return data.mods();
        },
      },
    ];
  }
  return [
    data.mods,
    data.carried,
    () => (data.wrapsAComponent() ? dataOf(data.given()) : data.given()),
  ];
}

export function createParts<
  Of extends string | Variables,
  Styles extends Compiled,
  Props extends Omit<StylesApiProps<Styles>, OwnableKey> &
    StyleProps &
    Styling & { component?: unknown },
  const Options extends PartsOptions<Of, Props, Styles>,
>(
  of: Of,
  compiled: Styles,
  props: TakenWith<Options, Props>,
  ...[options]: [Of] extends [Variables]
    ? [options: Options & OwnOnly<Options, Props> & NoFallbackBeside<Options>]
    : [options?: Options & OwnOnly<Options, Props> & NoFallbackBeside<Options>]
): Parts<Styles, Props, KeptBy<Options> & keyof Props, ControlOf<Options>, ForwardedOf<Options>>;
export function createParts(
  of: string | Variables,
  compiled: Compiled,
  props: PartsInput,
  options?: Partial<Omit<PartsOptions<Variables, PartsInput, Compiled>, "own" | "fallback">> & {
    readonly own?: PartAttributes;
    readonly fallback?: Readonly<Record<string, () => unknown>>;
  },
): Parts<Compiled, PartsInput, never> {
  const component = typeof of === "string" ? of : of.component;
  const theme = useTheme();
  const own = [
    options?.color === undefined ? undefined : colorResolver(options.color, props, theme),
    typeof of === "string" || options?.variables === undefined
      ? undefined
      : variablesResolver(of, options.variables, props, options.queries, options.report),
  ].filter(isResolver);
  const rest = omit(props, ...(options?.keep ?? []), ...own.flatMap(({ keys }) => keys));
  const resolvers = [...own, stylePropResolver(rest)];
  const wraps = options?.wraps;
  const rootIsGivenAFunction = () =>
    !isGiven(props.renderRoot) && typeof props.component === "function";
  const wrapsAComponent = () => wraps !== undefined || rootIsGivenAFunction();
  const wrappedParts = () => (wraps ?? []).filter((name) => name !== rootPart);
  const stylesApi = merge(
    omit(rest, (key) => !isPassedToAComponentRoot(key)),
    wraps === undefined
      ? {
          get classes() {
            return props.classes === undefined
              ? undefined
              : classesOf(props.classes, theme(), props);
          },
          get styles() {
            if (props.styles === undefined && props.vars === undefined) return undefined;
            const named = [
              ...Object.keys(partsOf(props.styles, theme(), props)),
              ...Object.keys(varsOf(props.vars, theme(), props)),
            ];
            return Object.fromEntries(
              [...new Set(named)].map((part) => [
                part,
                givenStyle(givenSource(props, part, theme)),
              ]),
            );
          },
        }
      : {
          get classes() {
            return Object.fromEntries(
              wrappedParts().map((name) => [
                name,
                [stableClass(component, name), sourcesOf(name).map(givenClass)],
              ]),
            );
          },
          get styles() {
            return Object.fromEntries(wrappedParts().map((name) => [name, partStyle(name)]));
          },
          get attributes() {
            const given = isRecord(props.attributes) ? props.attributes : {};
            return {
              ...given,
              root: {
                ...dataOf(carriedAttributes(rootPart, true)),
                ...(isRecord(given.root) ? given.root : {}),
              },
            };
          },
        },
  );
  const ownAttributes = options?.own ?? {};
  const ownNames = new Set(Object.keys(ownAttributes).map(asciiLowercase));
  const owned = (key: PropertyKey) =>
    options?.owns?.(typeof key === "string" ? ariaName(key) : key) === true ||
    (typeof key === "string" &&
      !rootIsGivenAFunction() &&
      !Object.hasOwn(ownAttributes, ariaName(key)) &&
      ownNames.has(asciiLowercase(key)));
  const kept = omit(rest, (key) => handled.has(key) || unwritable(key) || owned(key));
  const converted = (key: PropertyKey) =>
    typeof key === "string" && ariaKey.test(key) && !wrapsAComponent();
  const fallsBack = (key: PropertyKey) =>
    converted(key) ||
    (typeof key === "string" && (Object.hasOwn(ownAttributes, key) || key.startsWith("data-")));
  const forwardedOver = (under: object): object => keptOver(under, kept, converted, fallsBack);
  const heldByTheConsumer = (attributes: readonly object[]): object[] => [
    forwardedOver(merge(...attributes, ownAttributes)),
    () => (wrapsAComponent() ? stylesApi : {}),
  ];
  const givenAttributes = (from: StylesApiInput, name: string, onRoot: boolean): PartAttributes => {
    const attributes = from.attributes?.[name];
    if (!isRecord(attributes)) return {};
    return Object.fromEntries(
      Object.entries(attributes)
        .filter(
          ([key, value]) =>
            !unwritable(key) &&
            !writtenAsAProperty(key) &&
            !(onRoot && owned(key)) &&
            isWritten(value),
        )
        .map(([key, value]) => [ariaName(key), ariaValue(key, value)]),
    );
  };
  const carriedAs = (name: string): (CarriedStyling & { readonly as: string }) | undefined => {
    const carried = options?.carried;
    const as =
      carried !== undefined && Object.hasOwn(carried.parts, name) ? carried.parts[name] : undefined;
    return carried === undefined || as === undefined ? undefined : { ...carried, as };
  };
  const sourcesOf = (name: string): readonly Source[] => {
    const carried = carriedAs(name);
    return [
      ...(carried === undefined
        ? []
        : [
            themeSource(carried.component, carried.as, carried.from, carried.theme),
            givenSource(carried.from, carried.as, carried.theme),
          ]),
      themeSource(component, name, props, theme),
      givenSource(props, name, theme),
    ];
  };
  const carriedAttributes = (name: string, onRoot: boolean): PartAttributes => {
    const carried = carriedAs(name);
    return carried === undefined ? {} : givenAttributes(carried.from, carried.as, onRoot);
  };
  const partClass = (name: string): JSX.ClassValue => {
    const carried = carriedAs(name);
    return [
      props.unstyled || (carried !== undefined && carried.passesUnstyled && carried.from.unstyled)
        ? undefined
        : compiledClass(compiled[name]),
      stableClass(component, name),
      carried === undefined ? undefined : stableClass(carried.component, carried.as),
      sourcesOf(name).map(givenClass),
    ];
  };
  const partStyle = (name: string): JSX.CSSProperties => inOrder(sourcesOf(name).map(givenStyle));
  const mods = () =>
    boxAttributes(rest, [
      ...resolvers.map(({ resolved }) => resolved().mod),
      options?.mod?.() ?? [],
    ]);
  const control = options?.control;
  const forwards = options?.forwards;
  const fallback = Object.entries(options?.fallback ?? {});
  const fallenBackOn = (name: string, given: Part): Part =>
    name === (control ?? rootPart) ? withFallback(given, fallback) : given;
  const rootData = rootDataSources({
    wraps: wraps !== undefined,
    wrapsAComponent,
    mods,
    carried: () => carriedAttributes(rootPart, true),
    given: () => givenAttributes(props, rootPart, true),
  });
  const root = merge(
    ...(control === undefined && forwards === undefined ? heldByTheConsumer(rootData) : rootData),
    {
      get class() {
        return [
          partClass(rootPart),
          resolvers.flatMap(({ resolved }) => resolved().classes),
          props.class,
        ];
      },
      get style() {
        const style = styleOf(props.style, theme());
        const given = withConsumerStyle(
          inOrder([
            options?.keptStyle?.() ?? {},
            ...resolvers.map(({ resolved }) => resolved().properties),
            partStyle(rootPart),
          ]),
          options?.sdkWritesStyle && (style !== undefined || !isServer)
            ? objectStyleOf(style)
            : style,
        );
        return options?.hiddenByStyle?.() ? displayedNone(given) : given;
      },
    },
  );
  const withoutProps = (attributes: PartAttributes): PartAttributes => {
    const props = new Set(Object.keys(kept).map(asciiLowercase));
    return Object.fromEntries(
      Object.entries(attributes).filter(([key]) => !props.has(asciiLowercase(key))),
    );
  };
  const attributesOfOption = (name: string, onRoot: boolean): PartAttributes =>
    givenAttributes(
      { attributes: { [name]: Reflect.get(options?.attributesOf ?? {}, name)?.() } },
      name,
      onRoot,
    );
  const partOf = (name: string): Part => {
    const attributes = [
      () =>
        control === name
          ? withoutProps(carriedAttributes(name, false))
          : carriedAttributes(name, false),
      () => attributesOfOption(name, control === name),
      () => givenAttributes(props, name, control === name),
    ];
    const given = merge(...(control === name ? heldByTheConsumer(attributes) : attributes), {
      get class() {
        return partClass(name);
      },
      get style() {
        return withConsumerStyle(partStyle(name));
      },
    });
    return fallenBackOn(name, given);
  };
  const controlPart = control === undefined ? undefined : partOf(control);
  const forwardedPart = forwardedPartOf(component, options, () => forwardedOver(ownAttributes));
  const part = (name: string): Part => {
    if (forwardedPart !== undefined && name === forwards) return forwardedPart;
    return controlPart !== undefined && name === control ? controlPart : partOf(name);
  };
  return { root: fallenBackOn(rootPart, root), part };
}
