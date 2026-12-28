import { type Accessor, onCleanup, untrack } from "solid-js";
import { optionIfLoaded } from "#/src/internal-access.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { createElementHolder } from "#/src/internal-element-holder.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { prefersReducedMotion } from "#/src/internal-reduced-motion.ts";
import {
  distanceTo,
  easeInOutQuad,
  type ScrollAlignment,
  type ScrollAxis,
} from "#/src/internal-scroll-geometry.ts";
import {
  phaseAfter,
  type ScrollPhase,
  type ScrollSignal,
} from "#/src/internal-scroll-into-view-decisions.ts";
import { createValue } from "#/src/internal-value.ts";
import type { MaybeAccessor, RefSetter } from "#/src/types.ts";

/**
 * Each option is read when a scroll starts, but `cancelable`, which is read at the wheel or touch,
 * and the two callbacks, which are read when the scroll ends. An option still loading then counts as
 * its default. A callback has none, so it must have loaded by the time the scroll ends.
 */
export type ScrollIntoViewOptions = {
  /** Called when a scroll reaches its target, once `scrolling` is on its way to `false`. */
  onScrollFinish?: () => void;
  /** Called when the user's wheel or touch ends a scroll. `cancel` does not call it. */
  onScrollCancel?: () => void;
  /** How long a scroll takes, in milliseconds. Default `1250`. `0` scrolls at once. */
  duration?: MaybeAccessor<number | undefined>;
  /** Which way it scrolls. Default `"y"`. */
  axis?: MaybeAccessor<ScrollAxis | undefined>;
  /** Maps the time gone, from 0 to 1, to the distance gone. By default it speeds up, then slows. */
  easing?: (progress: number) => number;
  /**
   * The space left between the target and the edge it is aligned with, in pixels. Not used for
   * `"center"`. Default `0`.
   */
  offset?: MaybeAccessor<number | undefined>;
  /** Whether a wheel or a touch move ends a scroll. Default `true`. */
  cancelable?: MaybeAccessor<boolean | undefined>;
  /**
   * For a list that scrolls to one of its rows as the user moves through them. `"start"` scrolls
   * only to a row before the start of the view, and `"end"` only to a row after its end. Any other
   * row stays where it is, one out of view on the other side too. On the x axis, a row within its
   * own width of that edge is scrolled to as well. `"center"` always scrolls. Use it with
   * `scrollableRef`. Default `false`.
   */
  isList?: MaybeAccessor<boolean | undefined>;
};

export type ScrollIntoViewRequest = {
  /** Which edge of the view the target is aligned with. Default `"start"`. */
  alignment?: ScrollAlignment;
};

export type ScrollIntoViewReturn<Target extends HTMLElement, Parent extends HTMLElement> = {
  /** The ref of the element that scrolls. Leave it out to scroll the page. */
  scrollableRef: RefSetter<Parent>;
  /** The ref of the element to scroll to. */
  targetRef: RefSetter<Target>;
  scrollIntoView: (request?: ScrollIntoViewRequest) => void;
  cancel: () => void;
  scrolling: Accessor<boolean>;
};

const edges = {
  x: { start: "left", size: "width", scroll: "scrollLeft", view: "innerWidth" },
  y: { start: "top", size: "height", scroll: "scrollTop", view: "innerHeight" },
} as const;

function scrolledBy(area: HTMLElement | undefined, axis: ScrollAxis): number {
  const { scroll } = edges[axis];
  if (area) return area[scroll];
  return document.body[scroll] + document.documentElement[scroll];
}

function scrollOf(area: HTMLElement | undefined, axis: ScrollAxis, position: number): void {
  const { start } = edges[axis];
  for (const element of area ? [area] : [document.body, document.documentElement]) {
    element.scrollTo({ [start]: position, behavior: "instant" });
  }
}

/**
 * Scrolls to an element with an animation the user can stop. `targetRef` goes on the element to
 * reach, and `scrollableRef` on the element that scrolls, or on none to scroll the page.
 * `scrollIntoView` measures both and scrolls there over `duration`. A call while a scroll runs
 * starts a new one from where the page is. `scrolling` is `true` while it runs.
 *
 * A wheel or a touch move ends the scroll at the next frame and calls `onScrollCancel`, unless
 * `cancelable` is `false`. `cancel` ends it at once and calls nothing. Disposing the owner, or
 * removing the element that scrolls, does the same. When the user prefers reduced motion, or
 * `duration` is `0`, the page is at the target before `scrollIntoView` returns, and
 * `onScrollFinish` has been called. A `scroll-behavior` of the page does not change the scroll.
 *
 * `scrollIntoView` does nothing while `targetRef` holds no element, on the server, and once the
 * owner is disposed. It moves no focus, so move focus too when the scroll is a user's way to that
 * content.
 *
 * ```tsx
 * const { targetRef, scrollIntoView } = createScrollIntoView<HTMLHeadingElement>({ offset: 60 });
 * return (
 *   <>
 *     <button onClick={() => scrollIntoView()}>Go to prices</button>
 *     <h2 ref={targetRef}>Prices</h2>
 *   </>
 * );
 * ```
 */
export function createScrollIntoView<
  Target extends HTMLElement = HTMLElement,
  Parent extends HTMLElement = HTMLElement,
>(options?: ScrollIntoViewOptions): ScrollIntoViewReturn<Target, Parent> {
  const scrolling = createValue(false);
  const animation: { phase: ScrollPhase; area?: Parent; release: () => void } = {
    phase: "idle",
    release: () => undefined,
  };
  const step = (signal: ScrollSignal) => {
    const { phase, end } = phaseAfter(animation.phase, signal);
    animation.phase = phase;
    if (phase === "idle") animation.release();
    scrolling.update(() => phase !== "idle");
    if (end === "finished") untrack(() => options?.onScrollFinish?.());
    if (end === "stopped") untrack(() => options?.onScrollCancel?.());
  };
  const cancel = () => {
    if (animation.phase !== "idle") step("cancelled");
  };
  const [scrollableRef, scrollable] = createElementHolder<Parent>((left) => {
    if (animation.area === left) cancel();
  });
  const [targetRef, targetHeld] = createElementHolder<Target>();
  onCleanup(cancel);

  const scrollIntoView = createBrowserCommand(
    function startScroll({ alignment = "start" }: ScrollIntoViewRequest = {}) {
      const target = targetHeld();
      if (!target) return;
      cancel();
      const area = scrollable();
      const axis = optionIfLoaded(() => options?.axis) ?? "y";
      const duration = optionIfLoaded(() => options?.duration) ?? 1250;
      const easing = optionIfLoaded(() => () => options?.easing) ?? easeInOutQuad;
      const atOnce = duration === 0 || prefersReducedMotion();
      const { start, size, view } = edges[axis];
      const box = target.getBoundingClientRect();
      const areaBox = (area ?? document.body).getBoundingClientRect();
      const from = scrolledBy(area, axis);
      const distance = distanceTo({
        axis,
        alignment,
        offset: optionIfLoaded(() => options?.offset) ?? 0,
        isList: optionIfLoaded(() => options?.isList) ?? false,
        fromStart: box[start] - areaBox[start],
        targetSize: box[size],
        viewSize: area ? areaBox[size] : window[view],
      });
      const to = area ? from + distance : distance;
      const startedAt = performance.now();
      const frame = { id: 0 };
      const move = () => {
        const progress = atOnce ? 1 : Math.min((performance.now() - startedAt) / duration, 1);
        scrollOf(area, axis, from + (to - from) * untrack(() => easing(progress)));
        if (progress < 1) frame.id = requestAnimationFrame(move);
        step(progress < 1 ? "frame" : "lastFrame");
      };
      animation.release = disposeAll([
        () => cancelAnimationFrame(frame.id),
        watchEvents(
          window,
          ["wheel", "touchmove"],
          () => {
            if (optionIfLoaded(() => options?.cancelable) ?? true) step("interrupted");
          },
          { passive: true },
        ),
      ]);
      animation.area = area;
      step("started");
      move();
    },
    () => undefined,
  );

  return { scrollableRef, targetRef, scrollIntoView, cancel, scrolling: scrolling.get };
}
