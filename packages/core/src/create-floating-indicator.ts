import { createMutationObserverTarget, createReducedMotion } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { type Accessor, createEffect, createMemo, createSignal, untrack } from "solid-js";
import { afterAll } from "#/src/after-transitions.ts";
import {
  elementsThatMove,
  elementsUpFrom,
  placeOver,
  rootsAround,
  slideOf,
} from "#/src/floating-indicator-place.ts";
import {
  callAfter,
  indicatorAfter,
  type IndicatorCall,
  type IndicatorCause,
  type IndicatorState,
  settledBy,
  stillAt,
} from "#/src/floating-indicator-states.ts";

type Followed = { readonly target: HTMLElement; readonly parent: HTMLElement };

type FloatingIndicatorOptions = {
  readonly target: Accessor<HTMLElement | null | undefined>;
  readonly parent: Accessor<HTMLElement | null | undefined>;
  readonly waitsForParent: Accessor<boolean>;
  readonly onCall: (call: IndicatorCall) => void;
};

export function createFloatingIndicator(options: FloatingIndicatorOptions) {
  let element: HTMLElement | undefined;
  let measured: Followed | undefined;
  const hydrated = createMemo(() => true, { ssrSource: "client", loadingValue: false });
  const followed = createMemo<Followed | undefined>(
    () => {
      const target = options.target();
      const parent = options.parent();
      return hydrated() && target && parent ? { target, parent } : undefined;
    },
    { equals: (one, other) => one?.target === other?.target && one?.parent === other?.parent },
  );
  const reducedMotion = createReducedMotion();
  const [parentSettled, setParentSettled] = createSignal(false);
  const hidden = () => options.waitsForParent() && !parentSettled() && !reducedMotion();
  const [indicator, setIndicator] = createSignal<IndicatorState>(stillAt(undefined));

  const follow = (cause: IndicatorCause) => {
    const place = measured && placeOver(measured.target, measured.parent);
    setIndicator((last) => indicatorAfter(last, cause, place, untrack(hidden)));
  };

  createEffect(
    () => (hydrated() ? options.parent() : undefined),
    (parent) => {
      if (!parent) return;
      const listening = new AbortController();
      const settle = ({ target }: Event) => {
        if (!(target instanceof Element) || !elementsUpFrom(parent).includes(target)) return;
        setParentSettled(true);
        follow("box");
      };
      for (const root of rootsAround(parent)) {
        root.addEventListener("transitionend", settle, { signal: listening.signal });
      }
      return () => listening.abort();
    },
  );

  createEffect(followed, (now) => {
    const cause = now?.parent === measured?.parent ? "target" : "box";
    measured = now;
    follow(cause);
    if (now === undefined) return;
    const sizes = new ResizeObserver(() => follow("box"));
    const paddings = new ResizeObserver(() => follow("box"));
    const watchBoxes = () => {
      sizes.disconnect();
      paddings.disconnect();
      for (const moving of elementsThatMove(now.target, now.parent)) {
        if (moving === element) continue;
        sizes.observe(moving, { box: "border-box" });
        paddings.observe(moving);
      }
    };
    const order = new MutationObserver(() => {
      follow("order");
      watchBoxes();
    });
    watchBoxes();
    order.observe(now.parent, { childList: true, subtree: true });
    return () => {
      sizes.disconnect();
      paddings.disconnect();
      order.disconnect();
    };
  });

  createEffect(
    indicator,
    (now, before = stillAt(undefined)) => {
      const call = callAfter(before, now);
      if (call !== undefined) options.onCall(call);
      const slide = slideOf(element);
      if (now.sliding) afterAll(slide, () => setIndicator((last) => settledBy(last, now)));
      else for (const transition of slide) transition.cancel();
    },
    { defer: true },
  );

  createMutationObserverTarget(
    () => follow("box"),
    { attributeFilter: ["dir"] },
    () => followed() && document.documentElement,
  );

  return {
    hidden,
    followed,
    isPlaced: () => indicator().place !== undefined,
    ref: (rendered: HTMLElement) => {
      element = rendered;
    },
    style: (): JSX.CSSProperties => {
      const { place } = indicator();
      if (place === undefined) return { visibility: "hidden" };
      return {
        height: `${place.height}px`,
        transform: `translate(${place.left}px, ${place.top}px)`,
        width: `${place.width}px`,
      };
    },
  };
}
