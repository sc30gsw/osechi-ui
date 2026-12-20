import { merge, omit } from "solid-js";
import { isServer, type JSX } from "@solidjs/web";
import { type BoxMod, boxAttributes, isRecord } from "#/src/box-mod.ts";
import {
  type ColorOption,
  type ColorPropKey,
  colorResolver,
  type FilledColorKey,
  type FilledColorOption,
} from "#/src/colors.ts";
import type { CarriedStyling } from "#/src/carried-styling.ts";
import { stableClass } from "#/src/stable-class.ts";
import { type Variables } from "#/src/variables.ts";
import { isGiven } from "#/src/is-given.ts";
import {
  carriedAttributes,
  dataOf,
  givenAttributes,
  isWritten,
  nothingRefused,
} from "#/src/part-attributes.ts";
import { ownershipOf } from "#/src/part-ownership.ts";
import {
  type CompiledPart,
  consumerClasses,
  consumerStyle,
  givenPartStyle,
  partClass,
  partStyle,
  type PartStyling,
  themeClasses,
  themeStyle,
  wrappedThemeClasses,
  wrappedThemeStyles,
} from "#/src/part-sources.ts";
import {
  type HandledKey,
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

export { carrierOf } from "#/src/carried-styling.ts";
export { givenUnder } from "#/src/part-attributes.ts";
export {
  type DefaultValues,
  defaultsOf,
  extend,
  type WithDefaults,
  withDefaults,
  withProps,
} from "#/src/defaults.ts";
export type { ControlledProps, ElementProps, PolymorphicProps } from "#/src/part-props.ts";
export type { CompiledPart } from "#/src/part-sources.ts";

export const rootPart = "root";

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
  const styling: PartStyling = {
    component,
    compiled,
    props,
    theme,
    carried: () => options?.carried,
  };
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
              [...new Set(named)].map((part) => [part, givenPartStyle(props, part, theme)]),
            );
          },
        }
      : {
          get classes() {
            return Object.fromEntries(
              wrappedParts().map((name) => [
                name,
                [stableClass(component, name), consumerClasses(styling, name)],
              ]),
            );
          },
          get styles() {
            return Object.fromEntries(
              wrappedParts().map((name) => [name, consumerStyle(styling, name)]),
            );
          },
          get [wrappedThemeClasses]() {
            return Object.fromEntries(
              wrappedParts().map((name) => [name, themeClasses(styling, name)]),
            );
          },
          get [wrappedThemeStyles]() {
            return Object.fromEntries(
              wrappedParts().map((name) => [name, themeStyle(styling, name)]),
            );
          },
          get attributes() {
            const given = isRecord(props.attributes) ? props.attributes : {};
            return {
              ...given,
              root: {
                ...dataOf(carriedAttributes(options?.carried, rootPart, ownership.owned)),
                ...(isRecord(given.root) ? given.root : {}),
              },
            };
          },
        },
  );
  const ownership = ownershipOf(rest, options, {
    givenAFunction: rootIsGivenAFunction,
    wrapsAComponent,
  });
  const heldByTheConsumer = (attributes: readonly object[]): object[] => [
    ownership.over(merge(...attributes, ownership.own)),
    () => (wrapsAComponent() ? stylesApi : {}),
  ];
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
    carried: () => carriedAttributes(options?.carried, rootPart, ownership.owned),
    given: () => givenAttributes(props, rootPart, ownership.owned),
  });
  const root = merge(
    ...(control === undefined && forwards === undefined ? heldByTheConsumer(rootData) : rootData),
    {
      get class() {
        return [
          partClass(styling, rootPart),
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
            partStyle(styling, rootPart),
          ]),
          options?.sdkWritesStyle && (style !== undefined || !isServer)
            ? objectStyleOf(style)
            : style,
        );
        return options?.hiddenByStyle?.() ? displayedNone(given) : given;
      },
    },
  );
  const refusedOn = (name: string) => (control === name ? ownership.owned : nothingRefused);
  const attributesOfOption = (name: string): PartAttributes =>
    givenAttributes(
      { attributes: { [name]: Reflect.get(options?.attributesOf ?? {}, name)?.() } },
      name,
      refusedOn(name),
    );
  const partOf = (name: string): Part => {
    const attributes = [
      () =>
        control === name
          ? ownership.withoutKept(carriedAttributes(options?.carried, name, nothingRefused))
          : carriedAttributes(options?.carried, name, nothingRefused),
      () => attributesOfOption(name),
      () => givenAttributes(props, name, refusedOn(name)),
    ];
    const given = merge(...(control === name ? heldByTheConsumer(attributes) : attributes), {
      get class() {
        return partClass(styling, name);
      },
      get style() {
        return withConsumerStyle(partStyle(styling, name));
      },
    });
    return fallenBackOn(name, given);
  };
  const controlPart = control === undefined ? undefined : partOf(control);
  const forwardedPart = forwardedPartOf(component, options, () => ownership.over(ownership.own));
  const part = (name: string): Part => {
    if (forwardedPart !== undefined && name === forwards) return forwardedPart;
    return controlPart !== undefined && name === control ? controlPart : partOf(name);
  };
  return { root: fallenBackOn(rootPart, root), part };
}
