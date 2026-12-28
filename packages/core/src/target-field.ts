import { createContext, createEffect, createMemo, omit, untrack, useContext } from "solid-js";
import { callHandler, callHandlerWith } from "#/src/call-handler.ts";
import { createFieldClaims } from "#/src/field-claims.ts";
import { giveRef } from "#/src/give-ref.ts";
import type { AnyProps } from "#/src/headless.ts";
import { isHandler } from "#/src/sole-element.ts";

export type TargetOffer = {
  readonly given: AnyProps;
  readonly claim: () => () => boolean;
};

export const TargetOfferContext = createContext<TargetOffer | null>(null);

export function createTargetOffer(given: AnyProps) {
  const claims = createFieldClaims<symbol>();
  return {
    given,
    claim: () => claims.claim(Symbol("field")),
    isTaken: () => Boolean(claims.holder()),
  };
}

export const offersCompletion = "aria-autocomplete";

type Handlers = Readonly<Record<`on${string}`, (...given: readonly unknown[]) => void>>;

type OfferedProps = {
  readonly id: () => unknown;
  readonly clicked: (event: MouseEvent) => void;
  readonly handlers: () => Handlers;
  readonly onTheField: () => AnyProps;
};

const nothingOffered: OfferedProps = {
  id: () => undefined,
  clicked: () => {},
  handlers: () => ({}),
  onTheField: () => ({}),
};

export function takeOfferedProps(own: () => AnyProps, ownRef: () => unknown): OfferedProps {
  const offer = useContext(TargetOfferContext);
  if (offer === null) return nothingOffered;
  const { given } = offer;
  const held = offer.claim();
  let field: Element | undefined;
  const reached = (element: Element) => {
    field = element;
    if (untrack(held)) giveRef(given.ref, element);
  };
  const ref = createMemo(
    (before: readonly unknown[] | undefined) => {
      const now = ownRef();
      return before !== undefined && before[0] === now ? before : [now, reached];
    },
    { lazy: true },
  );
  createEffect(held, (holds, heldBefore) => {
    if (holds && heldBefore === false && field !== undefined) giveRef(given.ref, field);
  });
  const chained = new Map<string, (...given: readonly unknown[]) => void>();
  const chainOf = (name: string) => {
    const made =
      chained.get(name) ??
      ((...called: readonly unknown[]) => {
        const [first, second] = untrack(() => [own()[name], given[name]]);
        callHandlerWith(first, called);
        callHandlerWith(second, called);
      });
    chained.set(name, made);
    return made;
  };
  const attributes = omit(given, "class", "id", "onClick", "ref");
  const suitsTheField = (name: string) =>
    name !== offersCompletion || (own().readonly ?? false) === false;
  const offeredNow = () =>
    held() ? Object.entries(attributes).filter(([, value]) => value !== undefined) : [];
  const handlers = () =>
    Object.fromEntries(
      offeredNow().flatMap(([name]) => (isHandler(name) ? [[name, chainOf(name)]] : [])),
    );
  return {
    id: () => (held() ? given.id : undefined),
    clicked: (event) => {
      if (untrack(held)) callHandler(given.onClick, event);
    },
    handlers,
    onTheField: () => ({
      ...Object.fromEntries(
        offeredNow().filter(([name]) => !isHandler(name) && suitsTheField(name)),
      ),
      ...handlers(),
      ref: ref(),
    }),
  };
}
