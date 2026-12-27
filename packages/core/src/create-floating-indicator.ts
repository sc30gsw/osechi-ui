import {
  createElementSize,
  createMutationObserverTarget,
  createReducedMotion,
  createWindowEvent,
} from "@osechi/primitives";
import { isServer, type JSX } from "@solidjs/web";
import { type Accessor, createEffect, createMemo, createSignal, untrack } from "solid-js";
import { afterTransitions } from "#/src/after-transitions.ts";
import { moveAtOnce, placeOver } from "#/src/floating-indicator-place.ts";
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
      return (isServer || hydrated()) && target && parent ? { target, parent } : undefined;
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

  createEffect(followed, (now) => {
    const cause = now?.parent === measured?.parent ? "target" : "box";
    measured = now;
    follow(cause);
  });

  createEffect(
    indicator,
    (now, before = stillAt(undefined)) => {
      const call = callAfter(before, now);
      if (call !== undefined) options.onCall(call);
      if (now.sliding)
        afterTransitions(element, () => setIndicator((last) => settledBy(last, now)));
      else moveAtOnce(element);
    },
    { defer: true },
  );

  const boxes = [
    createElementSize({ box: "border-box" }),
    createElementSize({ box: "border-box" }),
  ] as const;
  createEffect(followed, (now) => {
    if (now === undefined) return;
    boxes[0].ref(now.target);
    boxes[1].ref(now.parent);
  });
  createEffect(
    () => boxes.map(({ width, height }) => [width(), height()]),
    () => follow("box"),
    { defer: true },
  );
  createMutationObserverTarget(
    () => follow("order"),
    { childList: true, subtree: true },
    () => followed()?.parent,
  );
  createMutationObserverTarget(
    () => follow("box"),
    { attributeFilter: ["dir"] },
    () => followed() && document.documentElement,
  );
  createWindowEvent("transitionend", ({ target }) => {
    if (measured === undefined || !(target instanceof Node)) return;
    if (!target.contains(measured.parent)) return;
    setParentSettled(true);
    follow("box");
  });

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
