import { type JSX, isServer } from "@solidjs/web";
import { children, createEffect, createMemo, merge, omit, untrack } from "solid-js";
import { giveRef } from "#/src/give-ref.ts";
import type { AnyProps } from "#/src/headless.ts";
import { attachProps, soleOf } from "#/src/sole-element.ts";
import { createTargetOffer, offersCompletion, TargetOfferContext } from "#/src/target-field.ts";

type TargetChild<Given> = JSX.Element | ((given: Given) => JSX.Element);

type SoleTargetProps<Given> = {
  readonly given: Given;
  readonly refusal: string;
  readonly toTheFieldInside?: boolean;
  readonly children: TargetChild<Given>;
};

type Offer = ReturnType<typeof createTargetOffer>;

function isRender<Given>(child: TargetChild<Given>): child is (given: Given) => JSX.Element {
  return typeof child === "function" && child.length > 0;
}

function attachWhatNoFieldTakes(element: Element, offer: Offer): void {
  const { given } = offer;
  const besideTheField = {
    ref: [],
    get class() {
      return given.class;
    },
  };
  attachProps(
    element,
    merge(() => {
      if (offer.isTaken()) return besideTheField;
      return element.hasAttribute("readonly") ? omit(given, offersCompletion) : given;
    }),
  );
  createEffect(offer.isTaken, (isTaken, wasTaken) => {
    if (!isTaken && wasTaken === true) giveRef(given.ref, element);
  });
}

function Attached<Given extends object>(
  props: SoleTargetProps<Given> & { readonly offer: Offer | undefined },
): JSX.Element {
  const offer = untrack(() => props.offer);
  const child = createMemo(() => props.children);
  const target = children(() => {
    const made = child();
    return isRender(made) ? (
      <TargetOfferContext value={null}>{made(props.given)}</TargetOfferContext>
    ) : (
      made
    );
  });
  const prepared = createMemo(() => {
    const rendered = target();
    const element = soleOf(
      rendered,
      untrack(() => props.refusal),
    );
    if (!isServer && !isRender(child()) && element instanceof Element) {
      untrack(() => {
        if (offer === undefined) attachProps(element, props.given as AnyProps);
        else attachWhatNoFieldTakes(element, offer);
      });
    }
    return rendered;
  });
  return <>{prepared()}</>;
}

export function SoleTarget<Given extends object>(props: SoleTargetProps<Given>): JSX.Element {
  const offer = untrack(() =>
    props.toTheFieldInside === true ? createTargetOffer(props.given as AnyProps) : undefined,
  );
  return (
    <TargetOfferContext value={offer ?? null}>
      <Attached {...props} offer={offer} />
    </TargetOfferContext>
  );
}
