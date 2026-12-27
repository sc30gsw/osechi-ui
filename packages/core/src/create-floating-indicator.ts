import { createReducedMotion } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { type Accessor, createEffect, createMemo, createSignal, untrack } from "solid-js";
import { afterAll, transitionsOf } from "#/src/after-transitions.ts";
import { isAround, placeOver, rootsAround } from "#/src/floating-indicator-place.ts";
import {
  callAfter,
  indicatorAfter,
  type IndicatorCall,
  type IndicatorCause,
  type IndicatorState,
  settledBy,
  stillAt,
} from "#/src/floating-indicator-states.ts";

const slidProperties = ["height", "transform", "width"];

type Followed = { readonly target: HTMLElement; readonly parent: HTMLElement };

type FloatingIndicatorOptions = {
  readonly target: Accessor<HTMLElement | null | undefined>;
  readonly parent: Accessor<HTMLElement | null | undefined>;
  readonly waitsForParent: Accessor<boolean>;
  readonly onCall: (call: IndicatorCall) => void;
};

type Observers = Partial<Pick<typeof globalThis, "ResizeObserver">>;

function watchSizes({ target, parent }: Followed, look: () => boolean): (() => void) | undefined {
  const view = parent.ownerDocument.defaultView;
  const { ResizeObserver }: Observers = view ?? {};
  if (view === null || ResizeObserver === undefined) return undefined;
  let frame = 0;
  const follow = () => {
    if (!look()) return;
    stop();
    frame = view.requestAnimationFrame(start);
  };
  const borders = new ResizeObserver(follow);
  const contents = new ResizeObserver(follow);
  const start = () => {
    borders.observe(target, { box: "border-box" });
    borders.observe(parent, { box: "border-box" });
    contents.observe(parent, { box: "content-box" });
  };
  const stop = () => {
    view.cancelAnimationFrame(frame);
    borders.disconnect();
    contents.disconnect();
  };
  start();
  return stop;
}

export function createFloatingIndicator(options: FloatingIndicatorOptions) {
  let element: HTMLElement | undefined;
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

  const look = (cause: IndicatorCause) => {
    const now = untrack(followed);
    const place = now && placeOver(now.target, now.parent);
    let hasChanged = false;
    setIndicator((last) => {
      const next = indicatorAfter(last, cause, place, untrack(hidden));
      hasChanged = next !== last;
      return next;
    });
    return hasChanged;
  };

  createEffect(
    () => (hydrated() ? options.parent() : undefined),
    (parent) => {
      if (!parent) return;
      const listening = new AbortController();
      const settle = ({ target }: Event) => {
        if (!isAround(target, parent)) return;
        setParentSettled(true);
        look("box");
      };
      for (const root of rootsAround(parent)) {
        root.addEventListener("transitionend", settle, { signal: listening.signal });
      }
      return () => listening.abort();
    },
  );

  createEffect(followed, (now, before) => {
    look(now?.parent === before?.parent ? "target" : "box");
    if (now === undefined) return;
    const stopWatching = watchSizes(now, () => look("box"));
    const order = new MutationObserver(() => look("order"));
    order.observe(now.parent, { childList: true, subtree: true });
    const direction = new MutationObserver(() => look("box"));
    const [page] = now.parent.ownerDocument.children;
    if (page) direction.observe(page, { attributeFilter: ["dir"] });
    return () => {
      stopWatching?.();
      order.disconnect();
      direction.disconnect();
    };
  });

  createEffect(
    indicator,
    (now, before = stillAt(undefined)) => {
      const call = callAfter(before, now);
      if (call !== undefined) options.onCall(call);
      const slide = transitionsOf(element, slidProperties);
      if (now.sliding) {
        afterAll(slide, () => {
          setIndicator((last) => settledBy(last, now));
          look("box");
        });
      } else {
        for (const transition of slide) transition.cancel();
      }
    },
    { defer: true },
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
