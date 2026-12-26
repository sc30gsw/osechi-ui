import { type JSX, isServer } from "@solidjs/web";
import { children, createMemo, untrack } from "solid-js";
import { attachProps, soleOf } from "#/src/sole-element.ts";
import { createTargetOffer, TargetOfferContext } from "#/src/target-field.ts";

export type TargetChild<Given> = JSX.Element | ((given: Given) => JSX.Element);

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

function Attached<Given extends object>(
  props: SoleTargetProps<Given> & { readonly offer: Offer | undefined },
): JSX.Element {
  const offer = untrack(() => props.offer);
  const child = createMemo(() =>
    offer === undefined ? props.children : offer.during(() => props.children),
  );
  const target = children(() => {
    const made = child();
    return isRender(made) ? made(props.given) : made;
  });
  const prepared = createMemo(() => {
    const rendered = target();
    const element = soleOf(
      rendered,
      untrack(() => props.refusal),
    );
    if (!isServer && !isRender(child()) && element instanceof Element) {
      const given = untrack(() => props.given) as Record<string, unknown>;
      const onItsRoot = {
        ref: [],
        get class() {
          return given.class;
        },
      };
      untrack(() => attachProps(element, offer?.isTaken() === true ? onItsRoot : given));
    }
    return rendered;
  });
  return <>{prepared()}</>;
}

export function SoleTarget<Given extends object>(props: SoleTargetProps<Given>): JSX.Element {
  const offer = untrack(() =>
    props.toTheFieldInside === true
      ? createTargetOffer(props.given as Record<string, unknown>)
      : undefined,
  );
  return (
    <TargetOfferContext value={offer ?? null}>
      <Attached {...props} offer={offer} />
    </TargetOfferContext>
  );
}
