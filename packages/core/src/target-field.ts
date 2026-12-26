import { createContext, createEffect, createMemo, omit, untrack, useContext } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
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
  let isWithheld = false;
  return {
    given,
    claim: () => (isWithheld ? () => false : claims.claim(Symbol("field"))),
    withhold: (withheld: boolean) => {
      isWithheld = withheld;
    },
    isTaken: () => claims.holder() !== undefined,
  };
}

type OfferedProps = {
  readonly id: () => unknown;
  readonly clicked: (event: MouseEvent) => void;
  readonly onTheField: () => AnyProps;
};

const nothingOffered: OfferedProps = {
  id: () => undefined,
  clicked: () => {},
  onTheField: () => ({}),
};

export function takeOfferedProps(own: () => AnyProps): OfferedProps {
  const offer = useContext(TargetOfferContext);
  if (offer === null) return nothingOffered;
  const { given } = offer;
  const held = offer.claim();
  let field: Element | undefined;
  const reached = (element: Element) => {
    field = element;
    if (untrack(held)) giveRef(given.ref, element);
  };
  const ref = createMemo(() => [own().ref, reached]);
  createEffect(held, (holds, heldBefore) => {
    if (holds && heldBefore === false && field !== undefined) giveRef(given.ref, field);
  });
  const chained = new Map<string, (event: Event) => void>();
  const chainOf = (name: string) => {
    const made =
      chained.get(name) ??
      ((event: Event) => {
        const [first, second] = untrack(() => [own()[name], given[name]]);
        callHandler(first, event);
        callHandler(second, event);
      });
    chained.set(name, made);
    return made;
  };
  const attributes = omit(given, "class", "id", "onClick", "ref");
  return {
    id: () => (held() ? given.id : undefined),
    clicked: (event) => {
      if (untrack(held)) callHandler(given.onClick, event);
    },
    onTheField: () => ({
      ...(held()
        ? Object.fromEntries(
            Object.entries(attributes).flatMap(([name, value]) =>
              value === undefined ? [] : [[name, isHandler(name) ? chainOf(name) : value]],
            ),
          )
        : {}),
      ref: ref(),
    }),
  };
}
