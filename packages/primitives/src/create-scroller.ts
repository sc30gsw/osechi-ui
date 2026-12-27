import { untrack } from "solid-js";
import { optionIfLoaded } from "#/src/internal-access.ts";
import { createElementValue, mapBrowserValue } from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { observe } from "#/src/internal-dom-observer.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { isNode } from "#/src/internal-node.ts";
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
  /** Called with both when `canScrollStart` or `canScrollEnd` changes, and not for an element whose content all fits from the start. */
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

/**
 * Scrolls an element's content sideways by buttons and by dragging it with a mouse. `ref` goes on
 * the element that scrolls and `dragHandlers` are spread beside it. `canScrollStart` and
 * `canScrollEnd` say whether more content waits on that side, with one pixel of tolerance. They
 * follow a scroll, a resize of the element or of any of its children, and content that comes or goes
 * anywhere inside it. `scrollStart` and `scrollEnd` scroll by `scrollAmount`, smoothly unless the
 * user prefers reduced motion. Both sides follow the element's direction.
 *
 * `isDragging` is `true` from the press of the primary button to its release, wherever the pointer
 * goes in between. A drag selects no text, and one that moved more than five pixels swallows the
 * click that ends it, so letting go over a link does not open it. The drag also ends when the window
 * loses focus, and when the browser starts its own drag of what was pressed: a link, an image or a
 * `draggable` element. Give links and images `draggable="false"` to drag the content by them. The
 * primitive writes no style, so give the element its `cursor` from `isDragging`.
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
        const { canScrollStart, canScrollEnd } = shown.view;
        if (sides.canScrollStart === canScrollStart && sides.canScrollEnd === canScrollEnd) return;
        show(sides);
        untrack(() => options?.onScrollStateChange?.(sides));
      };
      const watchSizes = () =>
        observe("ResizeObserver", [element, ...element.children], undefined, measure);
      const sizes = { stopWatching: watchSizes() };

      const drag: { state: ScrollerDrag; stopFollowing: () => void } = {
        state: { drag: "none", swallowing: false },
        stopFollowing: () => undefined,
      };
      const step = (signal: DragSignal) => {
        drag.state = dragAfter(drag.state, signal);
        show({ dragging: drag.state.drag !== "none" });
      };
      const end = (signal: "released" | "dropped") => {
        drag.stopFollowing();
        step(signal);
      };
      const swallow: { expiry: ReturnType<typeof setTimeout> | undefined } = { expiry: undefined };
      const release = () => {
        end("released");
        clearTimeout(swallow.expiry);
        if (drag.state.swallowing) swallow.expiry = setTimeout(() => step("expired"), 0);
      };
      const follow = (press: MouseEvent) => {
        const from = { x: press.clientX, scrollLeft: element.scrollLeft };
        const pressed = press.target;
        return disposeAll([
          watchEvents(element.ownerDocument, ["mousemove"], (event) => {
            if ((event.buttons & primaryButton.inButtons) === 0) {
              end("dropped");
              return;
            }
            event.preventDefault();
            const walked = event.clientX - from.x;
            if (isADrag(walked)) step("movedFar");
            element.scrollLeft = from.scrollLeft - walked;
          }),
          watchEvents(element.ownerDocument, ["mouseup"], release),
          watchEvents(element.ownerDocument, ["selectstart"], (event) => event.preventDefault()),
          watchEvents<HTMLElement, "dragstart">(element, ["dragstart"], (event) => {
            const ownDrag =
              isNode(event.target) && isNode(pressed) && event.target.contains(pressed);
            if (ownDrag) end("dropped");
            else event.preventDefault();
          }),
          watchEvents(window, ["blur"], () => end("dropped")),
        ]);
      };

      current.held = {
        pressed: (event) => {
          const draggable = optionIfLoaded(() => options?.draggable) ?? true;
          if (!draggable || event.button !== primaryButton.button) return;
          drag.stopFollowing();
          drag.stopFollowing = follow(event);
          step("pressed");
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
        observe("MutationObserver", element, { childList: true, subtree: true }, () => {
          sizes.stopWatching();
          sizes.stopWatching = watchSizes();
          measure();
        }),
        watchEvents<HTMLElement, "scroll">(element, ["scroll"], measure, { passive: true }),
        watchEvents(window, ["click"], (event) => {
          if (!drag.state.swallowing) return;
          event.stopPropagation();
          event.preventDefault();
        }),
        () => sizes.stopWatching(),
        () => drag.stopFollowing(),
        () => clearTimeout(swallow.expiry),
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
