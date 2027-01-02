import type { Interaction } from "#/src/interaction-classes.ts";
import { createMemo, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { type BoxMod, boxAttributes, isRecord } from "#/src/box-mod.ts";
import {
  type ColorOption,
  type ColorPropKey,
  colorResolver,
  type FilledColorKey,
  type FilledColorOption,
} from "#/src/colors.ts";
import { type CarriedStyling, wrappedThemeOf } from "#/src/carried-styling.ts";
import { isHeadlessLook } from "#/src/headless-look.ts";
import { useStaticClasses } from "#/src/static-classes.ts";
import { type Variables } from "#/src/variables.ts";
import { withoutImportantOn } from "#/src/css-syntax.ts";
import { isGiven } from "#/src/is-given.ts";
import { type GivenLook, joinedLook } from "#/src/joined-look.ts";
import {
  carriedAttributes,
  dataOf,
  givenAttributes,
  givenToAComponent,
  givenUnder,
  nothingRefused,
} from "#/src/part-attributes.ts";
import { focusOnceAdded } from "#/src/focus-once-added.ts";
import { FieldBox } from "#/src/field-box.ts";
import { ownershipOf } from "#/src/part-ownership.ts";
import { type MovingPanel, panelMotionClass } from "#/src/panel-motion.ts";
import {
  type CompiledPart,
  consumerClasses,
  consumerStyle,
  givenPartStyles,
  isUnstyled,
  libraryClass,
  partClass,
  partStyle,
  staticPartClasses,
  type PartStyling,
  themeClasses,
  themeStyle,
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
  type Style,
  styleOf,
  withConsumerStyle,
} from "#/src/styles-api.ts";
import { shrinksTowardsThePointer, shrinksWhilePressed } from "#/src/press-origin.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { useTheme } from "#/src/theme-context.ts";
import type { ContainerQueries, Used } from "#/src/query-container.ts";
import {
  hiddenOverDisplay,
  hiddenOverStyles,
  type VariableSource,
  type Resolver,
  type StyleProps,
  stylePropResolver,
  themedUnder,
  variablesResolver,
} from "#/src/style-props.ts";

export { carrierOf } from "#/src/carried-styling.ts";
export { givenUnder } from "#/src/part-attributes.ts";
export {
  type DefaultValues,
  defaultsOf,
  defaultsWithoutLook,
  extend,
  type WithDefaults,
  withDefaults,
  markChevronFill,
  withProps,
} from "#/src/defaults.ts";
export type { ControlledProps, ElementProps, PolymorphicProps } from "#/src/part-props.ts";
export type { CompiledPart } from "#/src/part-sources.ts";

export const rootPart = "root";

export function componentOf(props: {
  readonly component?: unknown;
  readonly renderRoot?: unknown;
}): unknown {
  return isGiven(props.renderRoot) ? undefined : props.component;
}

type Part = {
  readonly class: JSX.ClassValue;
  readonly style: Style | undefined;
};

export type GivenToPart = () => GivenLook | undefined;

type DisabledAttributes = {
  readonly disabled?: boolean | "";
  readonly "data-disabled"?: unknown;
};

type IsPressable = (drawn: DisabledAttributes) => boolean;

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

type NameOf<Of> = Of extends { readonly component: infer Component } ? Component : Of;

type OwnKey<Props> = Exclude<keyof Props, HandledKey | "ref" | `data-${string}` | `on${string}`>;

type OwnGiven<Options> = Options extends { readonly own?: infer Given } ? Given : never;

export type OwnOnly<Options, Props> = {
  readonly own?: {
    readonly [Key in keyof OwnGiven<Options>]: Key extends OwnKey<Props> ? Props[Key] : never;
  };
};

type ContextOf<Props> = Props extends { readonly vars?: infer Given }
  ? NonNullable<Given> extends (theme: never, props: never, context: infer Context) => unknown
    ? Context
    : undefined
  : undefined;

export type PartsOptions<Of, Props, Styles = object> = VariablesOption<Of, Props> & {
  readonly context?: () => ContextOf<Props>;
  readonly keep?: readonly (keyof Props & string)[];
  readonly own?: { readonly [Key in OwnKey<Props>]?: Props[Key] };
  readonly owns?: (key: PropertyKey) => boolean;
  readonly mod?: () => BoxMod;
  readonly color?: ColorOption | FilledColorOption;
  readonly queries?: () => ContainerQueries | undefined;
  readonly report?: (used: () => readonly Used[]) => void;
  readonly carried?: CarriedStyling;
  readonly hiddenByStyle?: () => boolean;
  readonly isPressable?: () => boolean;
  readonly ring?: Interaction["ring"];
  readonly hiddenByAttribute?: () => boolean;
  readonly keptStyle?: () => JSX.CSSProperties;
  readonly winningStyle?: () => JSX.CSSProperties;
  readonly motion?: Extract<MovingPanel, NameOf<Of>>;
  readonly attributesOf?: {
    readonly [Name in Exclude<keyof Styles, "root">]?: () => PartAttributes | undefined;
  };
  readonly control?: OtherPart<Styles>;
  readonly forwards?: CarriedPartOf<Props, Styles>;
  readonly fallback?: {
    readonly [
      Name in Extract<OwnKey<Props>, Lowercase<`aria-${string}`> | "role" | "type">
    ]?: () => Props[Name];
  };
  readonly wraps?: readonly string[];
  readonly drawnByComponents?: readonly (keyof Styles & string)[];
  readonly handsOnStylesApi?: true;
  readonly outerPart?: () => OtherPart<Styles> | undefined;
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

type InsideOf<Options> = Options extends { readonly outerPart: unknown } ? typeof rootPart : never;

type TakenWith<Options, Props> = Options extends { color: ColorOption<infer Variant> }
  ? Props & { readonly variant?: Variant }
  : Options extends { color: FilledColorOption }
    ? Props & { readonly gradient?: never }
    : Options extends { readonly wraps: readonly string[] }
      ? Props
      : Props & {
          readonly [Key in Exclude<ColorPropKey, "variant" | KeptBy<Options>>]?: never;
        };

type Parts<
  Styles,
  Props,
  KeptOffRoot extends keyof Props,
  Control extends string = never,
  Forwarded extends string = never,
  Inside extends string = never,
> = [Control | Forwarded] extends [never]
  ? {
      root: RootProps<Props, KeptOffRoot>;
      part: (
        name: OtherPart<Styles> | Inside,
        given?: GivenToPart,
        isPressable?: IsPressable,
      ) => Part;
    }
  : {
      root: Part;
      part: <Name extends OtherPart<Styles> | Control | Forwarded>(
        name: Name,
        ...given: Name extends Control | Forwarded ? [] : [given?: GivenToPart]
      ) => Name extends Control
        ? RootProps<Props, KeptOffRoot>
        : Name extends Forwarded
          ? Omit<Props, HandledKey | KeptOffRoot>
          : Part;
    };

type PartsInput = StylesApiProps<Compiled, object, never> &
  StyleProps &
  Styling & { component?: unknown } & Record<string, unknown>;

function isResolver(resolver: Resolver | undefined): resolver is Resolver {
  return resolver !== undefined;
}

function readOnce(reads: Readonly<Record<string, () => unknown>>): object {
  return Object.defineProperties(
    {},
    Object.fromEntries(
      Object.entries(reads).map(([key, read]) => [
        key,
        { enumerable: true, configurable: true, get: createMemo(read, { lazy: true }) },
      ]),
    ),
  );
}

function readWhenAsked<Given>(
  names: readonly string[],
  read: (name: string) => Given,
): Readonly<Record<string, Given>> {
  return new Proxy<Record<string, Given>>(
    {},
    {
      get: (_none, name) =>
        typeof name === "string" && names.includes(name) ? read(name) : undefined,
    },
  );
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

function withFallback(
  given: Part,
  fallback: readonly [string, () => unknown][],
  handedOn: () => unknown,
): Part {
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
            get: () => givenUnder(given, key) ?? givenUnder(handedOn(), key) ?? make(),
          },
        ]),
      ),
    ),
  );
}

export function createParts<
  Of extends string | Variables,
  Styles extends Compiled,
  Props extends Omit<StylesApiProps<Styles, never, never>, OwnableKey> &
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
): Parts<
  Styles,
  Props,
  KeptBy<Options> & keyof Props,
  ControlOf<Options>,
  ForwardedOf<Options>,
  InsideOf<Options>
>;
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
  const isHeadless = isHeadlessLook();
  const styling: PartStyling = {
    component,
    compiled,
    props,
    theme,
    context: () => options?.context?.(),
    carried: () => options?.carried,
    staticClasses: useStaticClasses(),
    isHeadless,
    ring: options?.ring,
  };
  const rootName = () => options?.outerPart?.() ?? rootPart;
  const isInside = () => rootName() !== rootPart;
  const handsRootToWrapped = () => options?.wraps !== undefined && !isInside();
  const own = [
    options?.color === undefined ? undefined : colorResolver(options.color, props, theme),
    typeof of === "string" || options?.variables === undefined
      ? undefined
      : variablesResolver(of, options.variables, props, theme, options.queries, options.report),
  ].filter(isResolver);
  const rest = omit(props, ...(options?.keep ?? []), ...own.flatMap(({ keys }) => keys));
  const resolvers = [...own, stylePropResolver(rest, theme)];
  const outerStyleProps = () => wrappedThemeOf(props)?.rootStyleProps?.() ?? [];
  const outerAttributes = () => wrappedThemeOf(props)?.rootAttributes ?? {};
  const rootStyleProps = () => [rest, ...outerStyleProps()];
  const wraps = options?.wraps;
  const rootIsGivenAFunction = () => {
    const given = componentOf(props);
    return typeof given === "function" && given !== FieldBox;
  };
  const wrapsAComponent = () => handsRootToWrapped() || rootIsGivenAFunction();
  const handsOnStylesApi = () =>
    handsRootToWrapped() || (options?.handsOnStylesApi === true && rootIsGivenAFunction());
  const wrappedParts = (wraps ?? []).filter((name) => name !== rootPart);
  const givenOf = (name: string): PartAttributes => {
    const given = isRecord(props.attributes) ? props.attributes[name] : undefined;
    return isRecord(given) ? given : {};
  };
  const handsOnAttributes = () => wraps?.length !== 0 && isRecord(props.attributes);
  const attributesHandedOn = (): Readonly<Record<string, unknown>> => ({
    ...(handsOnAttributes() ? props.attributes : {}),
    ...Object.fromEntries(
      wrappedParts.map((name) => [
        name,
        { ...carriedAttributes(options?.carried, name, nothingRefused), ...givenOf(name) },
      ]),
    ),
    [rootPart]: {
      ...carriedAttributes(options?.carried, rootPart, ownership.owned),
      ...givenOf(rootPart),
    },
  });
  const drawnInTheWrapped = <Given>(read: (styling: PartStyling, name: string) => Given) => {
    const drawnWith = (context: unknown) => (name: string) =>
      read({ ...styling, context: () => context }, name);
    const withoutContext = createMemo(
      () => Object.fromEntries(wrappedParts.map((name) => [name, drawnWith(undefined)(name)])),
      { lazy: true },
    );
    return (_theme: OsechiTheme, _props: object, context: unknown) =>
      context === undefined ? withoutContext() : readWhenAsked(wrappedParts, drawnWith(context));
  };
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
            return givenPartStyles(props, theme());
          },
        }
      : readOnce({
          classes: () =>
            drawnInTheWrapped((drawn, name) => [
              libraryClass(drawn, name),
              staticPartClasses(drawn, name),
              consumerClasses(drawn, name),
            ]),
          styles: () => drawnInTheWrapped(consumerStyle),
          wrappedTheme: () => ({
            classes: drawnInTheWrapped(themeClasses),
            styles: drawnInTheWrapped(themeStyle),
            attributes: handsOnAttributes() ? undefined : attributesHandedOn(),
            ...(isInside() ? {} : { rootStyleProps, rootAttributes: outerAttributes() }),
          }),
          attributes: () => (handsOnAttributes() ? attributesHandedOn() : undefined),
          mod: () => (isInside() ? undefined : mods()),
          unstyled: () => isUnstyled(props, options?.carried),
        }),
  );
  const ownership = ownershipOf(rest, options, {
    givenAFunction: rootIsGivenAFunction,
    wrapsAComponent,
  });
  const heldByTheConsumer = (attributes: readonly object[]): object[] => [
    ownership.over(merge(...attributes, ownership.own)),
    () => (handsOnStylesApi() ? stylesApi : {}),
  ];
  const mods = () =>
    boxAttributes(rest, [
      ...resolvers.map(({ resolved }) => resolved().mod),
      options?.mod?.() ?? [],
    ]);
  const control = options?.control;
  const forwards = options?.forwards;
  const fallback = Object.entries(options?.fallback ?? {});
  const heldWherePressed = (name: string, given: Part): Part =>
    shrinksWhilePressed(compiled[name])
      ? merge(given, {
          onPointerDown: shrinksTowardsThePointer(() => Reflect.get(given, "onPointerDown")),
        })
      : given;
  const fallenBackOn = (name: string, given: Part): Part => {
    if (name !== (control ?? rootPart)) return given;
    const holder = withFallback(given, fallback, () =>
      wraps === undefined ? undefined : attributesHandedOn()[rootPart],
    );
    const drawsItsRoot = wraps === undefined || options?.outerPart !== undefined;
    return drawsItsRoot && forwards === undefined ? focusOnceAdded(rest, holder) : holder;
  };
  const givenTo = (name: string, sources: readonly (() => PartAttributes)[]) =>
    options?.drawnByComponents?.includes(name) === true
      ? [() => givenToAComponent(Object.assign({}, ...sources.map((read) => read())))]
      : sources;
  const ownData = [
    mods,
    ...givenTo(rootPart, [
      () => carriedAttributes(options?.carried, rootName(), ownership.owned),
      () => {
        const given = givenAttributes(props, rootName(), ownership.owned);
        return handsOnStylesApi() ? dataOf(given) : given;
      },
    ]),
    outerAttributes,
  ];
  const rootData = ownData.map((read) => () => (handsRootToWrapped() ? {} : read()));
  const root = merge(
    ...(control === undefined && forwards === undefined ? heldByTheConsumer(rootData) : rootData),
    {
      get class() {
        return [
          options?.motion === undefined || isHeadless
            ? undefined
            : panelMotionClass(options.motion),
          partClass(styling, rootName(), options?.isPressable),
          resolvers.flatMap(({ resolved }) => resolved().classes),
          props.class,
        ];
      },
      get style() {
        const styled = withConsumerStyle(
          inOrder([
            options?.keptStyle?.() ?? {},
            ...resolvers.map(({ resolved }) => resolved().properties),
            outerStyleProps().reduce(
              (themed, given) => hiddenOverStyles(themed, given, theme()),
              themedUnder(rootStyleProps, themeStyle(styling, rootName()), theme()),
            ),
            consumerStyle(styling, rootName()),
          ]),
          styleOf(props.style, theme()),
          options?.winningStyle?.(),
        );
        const given = hiddenOverDisplay(styled, rest, theme());
        const hiddenByStyle = options?.hiddenByStyle?.() === true;
        if (!hiddenByStyle && !options?.hiddenByAttribute?.()) return given;
        const yielding = typeof given === "string" ? withoutImportantOn("display", given) : given;
        return hiddenByStyle ? mergedStyle([yielding, { display: "none" }]) : yielding;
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
  const partOf = (name: string, readGiven?: GivenToPart, isPressable?: IsPressable): Part => {
    const givenToPart = readGiven && createMemo(readGiven, { lazy: true });
    const sources = [
      () => givenToPart?.() ?? {},
      ...givenTo(name, [
        () =>
          control === name
            ? ownership.withoutKept(carriedAttributes(options?.carried, name, nothingRefused))
            : carriedAttributes(options?.carried, name, nothingRefused),
        () => attributesOfOption(name),
        () => givenAttributes(props, name, refusedOn(name)),
      ]),
    ];
    const attributes: DisabledAttributes = merge(
      ...(control === name ? heldByTheConsumer(sources) : sources),
    );
    const own = {
      get class() {
        return partClass(styling, name, isPressable && (() => isPressable(attributes)));
      },
      get style() {
        return withConsumerStyle(partStyle(styling, name));
      },
    };
    const given = merge(
      attributes,
      givenToPart === undefined ? own : joinedLook(own, givenToPart, theme),
    );
    return heldWherePressed(name, fallenBackOn(name, given));
  };
  const controlPart = control === undefined ? undefined : partOf(control);
  const insidePart = () =>
    merge(stylesApi, {
      get class() {
        return partClass(styling, rootPart);
      },
      get style() {
        return withConsumerStyle(partStyle(styling, rootPart));
      },
    });
  const forwardedPart = forwardedPartOf(component, options, () => ownership.over(ownership.own));
  const part = (name: string, given?: GivenToPart, isPressable?: IsPressable): Part => {
    if (forwardedPart !== undefined && name === forwards) return forwardedPart;
    if (name === rootPart) return insidePart();
    return controlPart !== undefined && name === control
      ? controlPart
      : partOf(name, given, isPressable);
  };
  return { root: heldWherePressed(rootPart, fallenBackOn(rootPart, root)), part };
}
