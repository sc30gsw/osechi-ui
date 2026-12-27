import { untrack } from "solid-js";
import { optionIfLoaded } from "#/src/internal-access.ts";
import { createElementValue, mapBrowserValue } from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { observe } from "#/src/internal-dom-observer.ts";
import { sameValue } from "#/src/internal-equal.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { holdNativeGestures } from "#/src/internal-native-gesture-hold.ts";
import { viewOf } from "#/src/internal-node.ts";
import { prefersReducedMotion } from "#/src/internal-reduced-motion.ts";
import { isADrag, type ScrollableSides, scrollableSides } from "#/src/internal-scroll-geometry.ts";
import {
  dragAfter,
  type DragSignal,
  type ScrollerDrag,
} from "#/src/internal-scroller-decisions.ts";
import type { BrowserValue, MaybeAccessor, RefSetter } from "#/src/types.ts";

/** Which ways the content can scroll. The start is the left in a left-to-right element, and the right in a right-to-left one. */
export type ScrollerState = ScrollableSides;

export type ScrollerOptions = {
  /** How many pixels `scrollStart` and `scrollEnd` scroll. Default `200`, also while it is loading. Read at each call. */
  scrollAmount?: MaybeAccessor<number | undefined>;
  /** Whether a mouse can drag the content. Default `true`, also while it is loading. Read when the primary button goes down. */
  draggable?: MaybeAccessor<boolean | undefined>;
  /**
   * Called with both when an element's sides differ from the ones last told, which start as `false`.
   * It is not called when the element goes away.
   */
  onScrollStateChange?: (state: ScrollerState) => void;
};

/** The handler that starts a drag of the content. Spread it on the element the ref is on. */
export type ScrollerDragHandlers = {
  onMouseDown: (event: MouseEvent) => void;
};

export type ScrollerReturn<E extends HTMLElement> = {
  ref: RefSetter<E>;
  canScrollStart: BrowserValue<boolean>;
  canScrollEnd: BrowserValue<boolean>;
  scrollStart: () => void;
  scrollEnd: () => void;
  isDragging: BrowserValue<boolean>;
  dragHandlers: ScrollerDragHandlers;
};

type ScrollerView = ScrollableSides & { readonly dragging: boolean };

type Held = {
  readonly pressed: (event: MouseEvent) => void;
  readonly scrollTowards: (side: "start" | "end") => void;
};

const primaryButton = { button: 0, inButtons: 1 } as const;

function isRightToLeft(element: HTMLElement): boolean {
  return getComputedStyle(element).direction === "rtl";
}

function contentDrag(element: HTMLElement, show: (dragging: boolean) => void) {
  const view = viewOf(element) ?? window;
  const held: {
    state: ScrollerDrag;
    unfollow: (() => void) | undefined;
    taskEnd: ReturnType<typeof setTimeout> | undefined;
  } = { state: { drag: "none", swallowing: false }, unfollow: undefined, taskEnd: undefined };

  const take = (signal: DragSignal) => {
    held.state = dragAfter(held.state, signal);
    if (held.state.drag === "none") {
      held.unfollow?.();
      held.unfollow = undefined;
    }
    clearTimeout(held.taskEnd);
    if (held.state.swallowing) held.taskEnd = setTimeout(() => take("expired"), 0);
    show(held.state.drag !== "none");
  };

  const follow = (press: MouseEvent) => {
    const from = { x: press.clientX, scrollLeft: element.scrollLeft };
    const pressed = press.composedPath();
    return disposeAll([
      watchEvents(element.ownerDocument, ["mousemove"], (event) => {
        if ((event.buttons & primaryButton.inButtons) === 0) {
          take("dropped");
          return;
        }
        event.preventDefault();
        const walked = event.clientX - from.x;
        if (isADrag(walked)) take("movedFar");
        element.scrollLeft = from.scrollLeft - walked;
      }),
      watchEvents(element.ownerDocument, ["mouseup"], (event) => {
        if (event.button === primaryButton.button) take("released");
      }),
      holdNativeGestures(press, (event) => {
        const [dragged] = event.composedPath();
        if (dragged && pressed.includes(dragged)) take("dropped");
        else event.preventDefault();
      }),
      watchEvents(view, ["blur"], () => take("dropped")),
    ]);
  };

  const stopSwallowing = watchEvents(view, ["click"], (event) => {
    if (!held.state.swallowing) return;
    event.stopPropagation();
    event.preventDefault();
  });

  const stopHearingPresses = watchEvents(view, ["keydown", "mousedown"], () => {
    if (held.state.swallowing) take("expired");
  });

  return {
    press: (event: MouseEvent) => {
      if (event.button !== primaryButton.button) return;
      held.unfollow?.();
      held.unfollow = follow(event);
      take("pressed");
    },
    stop: () => {
      held.unfollow?.();
      clearTimeout(held.taskEnd);
      stopSwallowing();
      stopHearingPresses();
    },
  };
}

/**
 * Scrolls an element's content sideways by buttons and by dragging it with a mouse. `ref` goes on
 * the element that scrolls and `dragHandlers` are spread beside it. `canScrollStart` and
 * `canScrollEnd` say whether more content waits on that side, with one pixel of tolerance. They
 * follow a scroll, a resize of the element or of any of its children, and content that comes or goes
 * anywhere inside it. `scrollStart` and `scrollEnd` scroll by `scrollAmount`, smoothly. For a user
 * who prefers reduced motion they leave the pace to the element's own `scroll-behavior`. Both sides
 * follow the element's direction.
 *
 * `isDragging` is `true` from the press of the primary button to its release, wherever the pointer
 * goes in between. A drag selects no text but in a field, and one that moved more than five pixels
 * swallows the click that ends it, so letting go over a link does not open it. The click of a key
 * or mouse button that goes down after the release goes through, however soon, unless that press
 * drags too. The drag also ends when the window loses focus, and when the browser starts its own
 * drag of what was pressed: a link, an image or a `draggable` element. Give links and images
 * `draggable="false"` to drag the content by them. The primitive writes no style, so give the
 * element its `cursor` from `isDragging`.
 *
 * The three values are `false` on the server, and until the element is measured, right after its ref
 * has it. The commands do nothing on the server, while no element is held, or once the owner is
 * disposed.
 *
 * ```tsx
 * const scroller = createScroller();
 * return (
 *   <>
 *     <button disabled={!scroller.canScrollStart()} onClick={scroller.scrollStart}>Back</button>
 *     <div ref={scroller.ref} {...scroller.dragHandlers} style={{ overflow: "auto" }}>...</div>
 *     <button disabled={!scroller.canScrollEnd()} onClick={scroller.scrollEnd}>Next</button>
 *   </>
 * );
 * ```
 */
export function createScroller<E extends HTMLElement = HTMLElement>(
  options?: ScrollerOptions,
): ScrollerReturn<E> {
  const still: ScrollerView = { canScrollStart: false, canScrollEnd: false, dragging: false };
  const current: { held?: Held } = {};
  const told: { sides: ScrollableSides } = {
    sides: { canScrollStart: false, canScrollEnd: false },
  };

  const [ref, view] = createElementValue<E, ScrollerView>(
    still,
    () => still,
    (element, deliver) => {
      const shown = { view: still };
      const show = (change: Partial<ScrollerView>) => {
        shown.view = { ...shown.view, ...change };
        deliver(shown.view);
      };

      const measure = () => {
        const fromStart = isRightToLeft(element) ? -element.scrollLeft : element.scrollLeft;
        const sides = scrollableSides(fromStart, element.scrollWidth - element.clientWidth);
        show(sides);
        if (sameValue(sides, told.sides)) return;
        told.sides = sides;
        untrack(() => options?.onScrollStateChange?.(sides));
      };
      const watchSizes = () =>
        observe("ResizeObserver", [element, ...element.children], undefined, measure);
      const sizes = { stopWatching: watchSizes() };

      const drag = contentDrag(element, (dragging) => show({ dragging }));

      current.held = {
        pressed: (event) => {
          if (optionIfLoaded(() => options?.draggable) ?? true) drag.press(event);
        },
        scrollTowards: (side) => {
          const amount = optionIfLoaded(() => options?.scrollAmount) ?? 200;
          const rightwards = (side === "end") !== isRightToLeft(element);
          element.scrollBy({
            left: rightwards ? amount : -amount,
            behavior: prefersReducedMotion() ? "auto" : "smooth",
          });
        },
      };
      return disposeAll([
        observe("MutationObserver", element, { childList: true, subtree: true }, (records) => {
          if (records.some(({ target }) => target === element)) {
            sizes.stopWatching();
            sizes.stopWatching = watchSizes();
          }
          measure();
        }),
        watchEvents<HTMLElement, "scroll">(element, ["scroll"], measure, { passive: true }),
        () => sizes.stopWatching(),
        drag.stop,
        () => {
          current.held = undefined;
        },
      ]);
    },
  );

  const scrollTowards = createBrowserCommand(
    (side: "start" | "end") => current.held?.scrollTowards(side),
    () => undefined,
  );

  return {
    ref,
    canScrollStart: mapBrowserValue(view, ({ canScrollStart }) => canScrollStart),
    canScrollEnd: mapBrowserValue(view, ({ canScrollEnd }) => canScrollEnd),
    scrollStart: () => scrollTowards("start"),
    scrollEnd: () => scrollTowards("end"),
    isDragging: mapBrowserValue(view, ({ dragging }) => dragging),
    dragHandlers: { onMouseDown: (event) => current.held?.pressed(event) },
  };
}
