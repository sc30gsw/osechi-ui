import { type Accessor, onCleanup } from "solid-js";
import { access } from "#/src/internal-access.ts";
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

/** Each option is read when a scroll starts, but `cancelable`, which is read at the wheel or touch. */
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
  /** The space left between the target and the edge it is aligned with, in pixels. Default `0`. */
  offset?: MaybeAccessor<number | undefined>;
  /** Whether a wheel or a touch move ends a scroll. Default `true`. */
  cancelable?: MaybeAccessor<boolean | undefined>;
  /**
   * For a list that scrolls to one of its rows: a row that is in view already stays where it is,
   * for the alignments `start` and `end`. Use it with `scrollableRef`. Default `false`.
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
  const { scroll } = edges[axis];
  for (const element of area ? [area] : [document.body, document.documentElement]) {
    element[scroll] = position;
  }
}

/**
 * Scrolls to an element with an animation the user can stop. `targetRef` goes on the element to
 * reach, and `scrollableRef` on the element that scrolls, or on none to scroll the page.
 * `scrollIntoView` measures both and scrolls there over `duration`. A call while a scroll runs
 * starts a new one from where the page is. `scrolling` is `true` while it runs.
 *
 * A wheel or a touch move ends the scroll at the next frame and calls `onScrollCancel`, unless
 * `cancelable` is `false`. `cancel` ends it at once and calls nothing. So do the disposal of the
 * owner and an element that scrolls and leaves the page. When the user prefers reduced motion, or
 * `duration` is `0`, the page is at the target before `scrollIntoView` returns, and
 * `onScrollFinish` has been called.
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
  const animation: { phase: ScrollPhase; release: () => void } = {
    phase: "idle",
    release: () => undefined,
  };
  const step = (signal: ScrollSignal) => {
    const { phase, end } = phaseAfter(animation.phase, signal);
    animation.phase = phase;
    if (phase === "idle") animation.release();
    scrolling.update(() => phase !== "idle");
    if (end === "finished") options?.onScrollFinish?.();
    if (end === "stopped") options?.onScrollCancel?.();
  };
  const cancel = () => {
    if (animation.phase !== "idle") step("cancelled");
  };
  const [scrollableRef, scrollable] = createElementHolder<Parent>(cancel);
  const [targetRef, targetHeld] = createElementHolder<Target>();
  onCleanup(() => {
    animation.phase = phaseAfter(animation.phase, "cancelled").phase;
    animation.release();
  });

  const scrollIntoView = createBrowserCommand(
    function startScroll({ alignment = "start" }: ScrollIntoViewRequest = {}) {
      const target = targetHeld();
      if (!target) return;
      cancel();
      const area = scrollable();
      const axis = access(options?.axis) ?? "y";
      const duration = access(options?.duration) ?? 1250;
      const easing = options?.easing ?? easeInOutQuad;
      const atOnce = duration === 0 || prefersReducedMotion();
      const { start, size, view } = edges[axis];
      const box = target.getBoundingClientRect();
      const areaBox = (area ?? document.body).getBoundingClientRect();
      const from = scrolledBy(area, axis);
      const distance = distanceTo({
        axis,
        alignment,
        offset: access(options?.offset) ?? 0,
        isList: access(options?.isList) ?? false,
        fromStart: box[start] - areaBox[start],
        targetSize: box[size],
        viewSize: area ? areaBox[size] : window[view],
      });
      const to = area ? from + distance : distance;
      const startedAt = performance.now();
      const frame = { id: 0 };
      const move = () => {
        const progress = atOnce ? 1 : Math.min((performance.now() - startedAt) / duration, 1);
        scrollOf(area, axis, from + (to - from) * easing(progress));
        if (progress < 1) frame.id = requestAnimationFrame(move);
        step(progress < 1 ? "frame" : "lastFrame");
      };
      animation.release = disposeAll([
        () => cancelAnimationFrame(frame.id),
        watchEvents(
          window,
          ["wheel", "touchmove"],
          () => {
            if (access(options?.cancelable) ?? true) step("interrupted");
          },
          { passive: true },
        ),
      ]);
      step("started");
      move();
    },
    () => undefined,
  );

  return { scrollableRef, targetRef, scrollIntoView, cancel, scrolling: scrolling.get };
}
