import {
  type ChangeSource as SdkChangeSource,
  type Feature,
  idPart,
  type OptionsOf,
  type Primitive,
  type PropsOf,
  type SlotName,
  type TypesOf,
} from "@ui-sdk/core";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { DelegatedEvents, isServer, type JSX } from "@solidjs/web";
import {
  createRoot,
  getOwner,
  isHydrating,
  merge,
  omit,
  onCleanup,
  onSettled,
  runWithOwner,
  untrack,
  useContext,
} from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import type { ChangeDetails } from "#/src/change-details.ts";
import { keepMeasures, type Measure } from "#/src/measured-style.ts";
import { type GivenToPart, rootPart } from "#/src/parts.ts";
import { PageNonceContext } from "#/src/run-time-style.ts";
import {
  classOnThePart,
  hearsHandler,
  idOnThePart,
  idToldTheSdk,
  stopsDispatch,
} from "#/src/seam-states.ts";
import { objectStyleOf, type Style, withConsumerStyle } from "#/src/styles-api.ts";
import { writeAttribute } from "#/src/write-attribute.ts";

import type { createAgent as createSdkAgent } from "@ui-sdk/core/agent";

export async function createAgent(
  options?: Parameters<typeof createSdkAgent>[0],
): Promise<ReturnType<typeof createSdkAgent>> {
  const { createAgent: create } = await import("@ui-sdk/core/agent");
  return create(options);
}

export { accordion, createAccordionController } from "@ui-sdk/core/accordion";
export { button } from "@ui-sdk/core/button";
export { carousel } from "@ui-sdk/core/carousel";
export { collapsible, createCollapsibleController } from "@ui-sdk/core/collapsible";
export { dialog } from "@ui-sdk/core/dialog";
export { input, textarea } from "@ui-sdk/core/input";
export {
  announce,
  bindHold,
  createAutoScroll,
  createChange,
  createReorder,
  createRovingFocus,
  createTypeahead,
  createVirtualizer,
  definePrimitive,
  isRTL,
  isTypeaheadKey,
  prepareAnnouncements,
  reorderMessage,
  type ReorderDraft,
  type ReorderMessage,
  selects,
} from "@ui-sdk/core";
export { usePrimitive };
export { createListboxController, listbox } from "@ui-sdk/core/listbox";
export { popover } from "@ui-sdk/core/popover";
export { scrollArea } from "@ui-sdk/core/scroll-area";
export { separator } from "@ui-sdk/core/separator";
export { progress } from "@ui-sdk/core/progress";
export { tabs } from "@ui-sdk/core/tabs";
export { tabsIndicator } from "@ui-sdk/core/renderer";
export { toggle } from "@ui-sdk/core/toggle";
export { tooltip } from "@ui-sdk/core/tooltip";
export { tree } from "@ui-sdk/core/tree";

type SdkChangeDetails<Reason extends string> = {
  readonly reason: Reason;
  readonly source: SdkChangeSource;
  readonly cancel: () => void;
};

export function changeDetailsOf<Reason extends string>(
  sdk: SdkChangeDetails<Reason>,
): ChangeDetails<Reason> {
  return { reason: sdk.reason, source: sdk.source, cancel: sdk.cancel };
}

export type AnyProps = Readonly<Record<string, unknown>>;

type ComponentProps = AnyProps & { readonly class?: never; readonly style?: never };

type Handled = Event & { readonly defaultPrevented: boolean };

type RefGiven = ((element: never) => void) | readonly ((element: never) => void)[];

type HandlerGiven =
  | ((event: never) => unknown)
  | readonly [(data: never, event: never) => unknown, unknown];

type SdkStyle = (written: JSX.CSSProperties) => JSX.CSSProperties;

type OwnGiven<Slot> = Slot extends { readonly own?: infer Own } ? Own : never;

type RootBehaviourProps<Given> = {
  readonly [Key in keyof OwnGiven<Given>]?: Key extends "ref"
    ? RefGiven
    : Key extends `on${Capitalize<string>}`
      ? HandlerGiven
      : never;
};

const handlerProp = /^on[A-Z]/;

function isHandlerProp(name: string): boolean {
  return handlerProp.test(name);
}

function isOursAlone(name: PropertyKey): boolean {
  return (
    typeof name === "string" &&
    (isHandlerProp(name) || name === "ref" || name === "class" || name === "style")
  );
}

const sdkPlacement =
  /^(?:position|top|right|bottom|left|inset(?:-(?:block|inline)(?:-(?:start|end))?)?|margin(?:-(?:top|right|bottom|left)|-(?:block|inline)(?:-(?:start|end))?)?)$/;

function isSdkOwned(property: string): boolean {
  return sdkPlacement.test(property) || property.startsWith("--");
}

function splitSdkStyle(style: JSX.CSSProperties): {
  yielded: JSX.CSSProperties;
  kept: JSX.CSSProperties;
} {
  const entries = Object.entries(style);
  return {
    yielded: Object.fromEntries(entries.filter(([property]) => !isSdkOwned(property))),
    kept: Object.fromEntries(entries.filter(([property]) => isSdkOwned(property))),
  };
}

export function partId(base: string | undefined, part: string, value: string): string | undefined {
  return base === undefined ? undefined : `${base}-${part}-${idPart(value)}`;
}

export function notBlank(part: string, value: unknown): string {
  if (typeof value === "string" && value.trim() !== "") return value;
  throw new Error(`${part} must be given a value that is not blank.`);
}

function oursAlone(names: readonly string[], attributes: AnyProps): AnyProps {
  return Object.defineProperties(
    {},
    Object.fromEntries(
      names.map((name) => [name, { enumerable: true, get: () => attributes[name] }]),
    ),
  );
}

type InThePage = { readonly leaving?: readonly string[] };

type SlotRules = {
  readonly ours?: readonly string[];
  readonly unheard?: readonly `on${string}`[];
  readonly hears?: (event: Event) => boolean;
  readonly around?: (theSdkHears: () => void) => void;
  readonly bindsInThePage?: InThePage;
  readonly sdkStyle?: SdkStyle;
};

export const isNoTab = (event: Event): boolean =>
  !(event instanceof KeyboardEvent && event.key === "Tab");

const isInThePage = (element: Element): boolean => element.isConnected && !isHydrating();

function boundInThePage(
  given: unknown,
  { leaving = [] }: InThePage,
): ((element: Element) => void)[] {
  const refs = [given].flat(Number.POSITIVE_INFINITY).filter((ref) => typeof ref === "function");
  const scope = createRoot(() => getOwner());
  let waiting: Element | undefined;
  if (!isServer) {
    onCleanup(() => {
      waiting = undefined;
    });
  }
  const bindIfInThePage = (element: Element) => {
    if (waiting !== element || !isInThePage(element)) return;
    waiting = undefined;
    const held = leaving.map((name) => [name, element.getAttribute(name)] as const);
    for (const ref of refs) ref(element);
    for (const [name, value] of held) writeAttribute(element, name, value);
  };
  return [
    (element) => {
      waiting = element;
      bindIfInThePage(element);
      if (waiting === undefined) return;
      queueMicrotask(() => bindIfInThePage(element));
      runWithOwner(scope, () => onSettled(() => bindIfInThePage(element)));
    },
  ];
}

export function bindSlot(
  styled: AnyProps,
  component: ComponentProps,
  slot: (attributes: AnyProps) => AnyProps,
  {
    ours = [],
    unheard = [],
    hears = () => true,
    around = (theSdkHears) => theSdkHears(),
    bindsInThePage,
    sdkStyle = (written) => written,
  }: SlotRules = {},
): AnyProps {
  const attributes = merge(omit(component, isOursAlone), omit(styled, isOursAlone), {
    get id() {
      return idToldTheSdk(styled.id, component.id);
    },
  });
  const behaviour = omit(slot(attributes), ...unheard);
  const inOrder: AnyProps[] = [styled, component, behaviour];
  const dispatchers = new Map<string, (event: Handled) => void>();
  const dispatcherOf = (name: string) => {
    const delegated = DelegatedEvents.has(name.slice(2).toLowerCase());
    const dispatch =
      dispatchers.get(name) ??
      ((event: Handled) => {
        let stopped = false;
        for (const props of inOrder) {
          if (!hearsHandler(props === behaviour, event.defaultPrevented, stopped)) continue;
          if (props === behaviour && !hears(event)) continue;
          const before = event.defaultPrevented;
          const call = () => callHandler(props[name], event, delegated);
          if (props === behaviour) around(call);
          else call();
          stopped = stopsDispatch(before, event.defaultPrevented);
        }
      });
    dispatchers.set(name, dispatch);
    return dispatch;
  };
  const handlers = () => {
    const names = inOrder.flatMap((props) => Object.keys(props)).filter(isHandlerProp);
    return Object.fromEntries(names.map((name) => [name, dispatcherOf(name)]));
  };
  return merge(behaviour, oursAlone(ours, attributes), handlers, {
    ref: untrack(() =>
      inOrder.flatMap((props) =>
        props === behaviour && bindsInThePage !== undefined
          ? boundInThePage(props.ref, bindsInThePage)
          : (props.ref ?? []),
      ),
    ),
    get id() {
      return idOnThePart(styled.id, component.id, behaviour.id);
    },
    get class() {
      return classOnThePart(styled.class);
    },
    get style() {
      const { yielded, kept } = splitSdkStyle(sdkStyle(objectStyleOf(behaviour.style)));
      return withConsumerStyle(yielded, styled.style as Style | undefined, kept);
    },
  });
}

type SlotPropsGetter<P extends Primitive, Slot extends SlotName<P>> =
  object extends PropsOf<P, Slot>
    ? { props?: () => PropsOf<P, Slot> }
    : { props: () => PropsOf<P, Slot> };

type Bound<P extends Primitive, Own = ComponentProps> = {
  [Slot in SlotName<P>]: {
    slot: Slot;
    own?: Own;
    given?: GivenToPart;
    measures?: readonly Measure[];
    block?: () => boolean;
  } & SlotRules &
    SlotPropsGetter<P, Slot>;
}[SlotName<P>];

type StyledParts<Root, Name extends string, Styled, Given extends readonly unknown[] = []> = {
  root: Root;
  part: (name: Name, ...given: Given) => Styled;
};

type BoundAtEachCall<P extends Primitive> = (...places: never[]) => Bound<P>;

type NamesBoundAtEachCall<Slots> = {
  [Part in keyof Slots]: Slots[Part] extends (...places: never[]) => unknown ? Part : never;
}[keyof Slots];

type PlacesOf<Slot> = Slot extends (...places: infer Places) => unknown ? Places : never;

type BoundParts<Root, Name extends string, Styled, Slots, Given extends readonly unknown[] = []> = {
  root: Root;
  part: ((name: Exclude<Name, NamesBoundAtEachCall<Slots>>) => Styled) &
    ((name: Exclude<Name, keyof Slots>, ...given: Given) => Styled) &
    (<At extends NamesBoundAtEachCall<Slots>>(
      name: At,
      given: () => object | undefined,
      ...places: PlacesOf<Slots[At]>
    ) => Styled);
};

type PassesChildrenThrough<Root> = "children" extends keyof Root
  ? [NonNullable<Root["children"]>] extends [never]
    ? false
    : true
  : false;

type RendersItsChildrenItself<Root> =
  PassesChildrenThrough<Root> extends true
    ? {
        readonly "bind takes no root that passes children through: keep children off the root in createParts and render them yourself": never;
      }
    : unknown;

type StyledByName = {
  readonly root: AnyProps;
  readonly part: (name: string, given?: () => object | undefined) => AnyProps;
};

type BoundSlot<P extends Primitive> = Bound<P> | BoundAtEachCall<P>;

type SlotsThatNeedNoProps<P extends Primitive> = {
  [Slot in SlotName<P>]: object extends PropsOf<P, Slot> ? Slot : never;
}[SlotName<P>];

type SlotAttributes = Omit<JSX.HTMLAttributes<Element>, "children" | "ref" | "style"> & {
  ref?: ((element: Element) => void)[];
  style?: JSX.CSSProperties;
};

type SlotGiven<P extends Primitive, Slot extends SlotName<P>, OnElement extends Element> = {
  own?: () => Omit<JSX.HTMLAttributes<OnElement>, "children">;
} & SlotPropsGetter<P, Slot>;

export type Behaviour<P extends Primitive> = {
  readonly api: TypesOf<P>["api"];
  /** The attributes, handlers and ref of one part. Handlers in `own` run before the SDK's, and `preventDefault` in one stops the SDK's. A ref in `own` is called once for each element, so make it outside `own`. */
  slot: <Slot extends SlotName<P>, OnElement extends Element = HTMLElement>(
    slot: Slot,
    ...given: object extends PropsOf<P, Slot>
      ? [given?: SlotGiven<P, Slot, OnElement>]
      : [given: SlotGiven<P, Slot, OnElement>]
  ) => SlotAttributes;
  present: <Slot extends SlotName<P>>(slot: Slot, props?: () => PropsOf<P, Slot>) => boolean;
  use: (feature: Feature<TypesOf<P>["api"]>) => void;
  subscribe: (listener: () => void) => () => void;
  refOf: (slot: SlotsThatNeedNoProps<P>) => (element: Element) => void;
  bind: <Root, Name extends string, Styled, Given extends readonly unknown[], Slots>(
    parts: StyledParts<Root, Name, Styled, Given> & RendersItsChildrenItself<Root>,
    slots: Slots & {
      [Part in keyof Slots]: Part extends typeof rootPart
        ? Bound<P, RootBehaviourProps<Slots[Part]>>
        : Part extends Name
          ? BoundSlot<P>
          : never;
    },
  ) => BoundParts<Root, Name, Styled, Slots, Given>;
};

const nothingOfItsOwn: ComponentProps = {};

const pageNonceProperty = "csp-nonce";

function giveTheSdkThePageNonce(nonce: string | undefined): void {
  if (isServer || nonce === undefined) return;
  if (document.head.querySelector(`meta[property="${pageNonceProperty}"]`)) return;
  const meta = document.createElement("meta");
  meta.setAttribute("property", pageNonceProperty);
  meta.nonce = nonce;
  document.head.append(meta);
}

function withRefsHeardOnce<Given extends AnyProps | ComponentProps>(
  given: Given,
  heardBy = new WeakSet<Element>(),
): Given {
  const refs = [untrack(() => given.ref)]
    .flat(Number.POSITIVE_INFINITY)
    .filter((ref) => typeof ref === "function");
  if (refs.length === 0) return given;
  const ref = (element: Element) => {
    if (heardBy.has(element)) return;
    heardBy.add(element);
    for (const each of refs) each(element);
  };
  return merge(given, { ref }) as Given;
}

export function createBehaviour<P extends Primitive>(
  primitive: P,
  options: () => OptionsOf<P>,
  applies?: () => boolean,
): Behaviour<P> {
  giveTheSdkThePageNonce(untrack(useContext(PageNonceContext)));
  const handle = usePrimitive(primitive, options);
  const bindTo = (
    look: AnyProps,
    { slot, props, own: given = nothingOfItsOwn, measures, block, ...rules }: Bound<P>,
  ): AnyProps => {
    const behaved = (styled: AnyProps, own: ComponentProps) =>
      bindSlot(styled, own, (attributes) => handle.slot(slot, props, attributes), rules);
    const sometimes = (styled: AnyProps, own: ComponentProps, doesApply: () => boolean) => {
      const withIt = behaved(styled, own);
      const without = bindSlot(styled, own, (attributes) => attributes);
      return merge(() => (doesApply() ? withIt : without));
    };
    const part =
      applies === undefined
        ? behaved(look, given)
        : sometimes(withRefsHeardOnce(look), withRefsHeardOnce(given), applies);
    return measures === undefined ? part : keepMeasures(part, measures, block);
  };
  const bind = (parts: StyledByName, slots: Readonly<Record<string, BoundSlot<P>>>) => {
    const bound = new Map(
      Object.entries(slots).flatMap(([name, slot]) =>
        typeof slot === "function"
          ? []
          : [
              [
                name,
                bindTo(name === rootPart ? parts.root : parts.part(name, slot.given), slot),
              ] as const,
            ],
      ),
    );
    return {
      root: bound.get(rootPart) ?? parts.root,
      part: (name: string, given?: () => object | undefined, ...places: unknown[]) => {
        const slot = slots[name];
        if (typeof slot === "function")
          return bindTo(parts.part(name, given), slot(...(places as never[])));
        return bound.get(name) ?? parts.part(name, given);
      },
    };
  };
  const elementsTold = new Map<SlotName<P>, WeakSet<Element>>();
  const toldIn = (slot: SlotName<P>) => {
    const known = elementsTold.get(slot);
    if (known !== undefined) return known;
    const told = new WeakSet<Element>();
    elementsTold.set(slot, told);
    return told;
  };
  const slotOf = (slot: SlotName<P>, { own, ...given }: { own?: () => AnyProps } = {}) =>
    bindTo(own === undefined ? {} : withRefsHeardOnce(merge(own), toldIn(slot)), {
      slot,
      ...given,
    } as Bound<P>);
  return {
    get api() {
      return handle.api;
    },
    slot: slotOf as Behaviour<P>["slot"],
    present: (slot, props) => handle.present(slot, props),
    use: (feature) => handle.instance.use(feature),
    subscribe: (listener) => handle.instance.subscribe(listener),
    refOf: (slot) => handle.slot(slot).ref,
    bind: bind as Behaviour<P>["bind"],
  };
}
