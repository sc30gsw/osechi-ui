import { untrack } from "solid-js";
import { optionIfLoaded } from "#/src/internal-access.ts";
import { createElementValue, mapBrowserValue } from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { observe } from "#/src/internal-dom-observer.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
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
  /** Whether a mouse can drag the content. Default `true`, also while it is loading. Read when a button goes down. */
  draggable?: MaybeAccessor<boolean | undefined>;
  /**
   * Called with what the element can do each time it is measured: once its ref has it, at each of
   * its scrolls, and when its size, its first child or its first child's size changes. It is called
   * for an answer equal to the one before too.
   */
  onScrollStateChange?: (state: ScrollerState) => void;
};

/** The handlers that drag the content. Spread them on the element the ref is on. */
export type ScrollerDragHandlers = {
  onMouseDown: (event: MouseEvent) => void;
  onMouseMove: (event: MouseEvent) => void;
  onMouseUp: () => void;
  onMouseLeave: () => void;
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

type Held<E extends HTMLElement> = {
  readonly element: E;
  readonly show: (change: Partial<ScrollerView>) => void;
  readonly draggable: () => boolean;
  readonly letGo: () => void;
  readonly scrollTowards: (side: "start" | "end") => void;
  drag: ScrollerDrag;
  from: { pageX: number; scrollLeft: number };
};

function isRightToLeft(element: HTMLElement): boolean {
  return getComputedStyle(element).direction === "rtl";
}

/**
 * Scrolls an element's content sideways by buttons and by dragging it with a mouse. `ref` goes on
 * the element that scrolls and `dragHandlers` are spread beside it. `canScrollStart` and
 * `canScrollEnd` say whether more content waits on that side, with one pixel of tolerance. They
 * follow a scroll, a resize of the element or of its first child, and children that come or go, so
 * put content of several children that change size in one wrapper. `scrollStart` and `scrollEnd`
 * scroll smoothly by `scrollAmount`. Both sides follow the element's direction.
 *
 * `isDragging` is `true` from the press to the release, or until the pointer leaves the element. A
 * drag selects no text, and one that moved more than five pixels swallows the click that ends it, so
 * letting go over a link does not open it. While `draggable`, the browser drags no link, image or
 * `draggable` element out of the element. The primitive writes no style, so give the element its
 * `cursor` from `isDragging`.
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
  const current: { held?: Held<E> } = {};
  const step = (held: Held<E>, signal: DragSignal) => {
    held.drag = dragAfter(held.drag, signal);
    held.show({ dragging: held.drag.dragging });
  };

  const [ref, view] = createElementValue<E, ScrollerView>(
    still,
    () => still,
    (element, deliver) => {
      const shown = { view: still };
      const swallow: { expiry: ReturnType<typeof setTimeout> | undefined } = { expiry: undefined };
      const held: Held<E> = {
        element,
        show: (change) => {
          shown.view = { ...shown.view, ...change };
          deliver(shown.view);
        },
        draggable: () => optionIfLoaded(() => options?.draggable) ?? true,
        letGo: () => {
          step(held, "released");
          clearTimeout(swallow.expiry);
          swallow.expiry = setTimeout(() => step(held, "expired"), 0);
        },
        scrollTowards: (side) => {
          const amount = optionIfLoaded(() => options?.scrollAmount) ?? 200;
          const rightwards = (side === "end") !== isRightToLeft(element);
          element.scrollBy({ left: rightwards ? amount : -amount, behavior: "smooth" });
        },
        drag: { dragging: false, moved: false, swallowing: false },
        from: { pageX: 0, scrollLeft: 0 },
      };
      const measure = () => {
        const fromStart = isRightToLeft(element) ? -element.scrollLeft : element.scrollLeft;
        const sides = scrollableSides(fromStart, element.scrollWidth - element.clientWidth);
        held.show(sides);
        untrack(() => options?.onScrollStateChange?.(sides));
      };
      const watchFirstChild = () => {
        const child = element.firstElementChild;
        return child ? observe("ResizeObserver", child, undefined, measure) : () => undefined;
      };
      const content = { stopWatching: watchFirstChild() };
      current.held = held;
      return disposeAll([
        observe("ResizeObserver", element, undefined, measure),
        observe("MutationObserver", element, { childList: true }, () => {
          content.stopWatching();
          content.stopWatching = watchFirstChild();
          measure();
        }),
        watchEvents<HTMLElement, "scroll">(element, ["scroll"], measure, { passive: true }),
        watchEvents<HTMLElement, "selectstart" | "dragstart">(
          element,
          ["selectstart", "dragstart"],
          (event) => {
            if (held.drag.dragging) event.preventDefault();
          },
        ),
        watchEvents<HTMLElement, "click">(element, ["click"], (event) => {
          if (!held.drag.swallowing) return;
          event.stopPropagation();
          event.preventDefault();
          step(held, "clicked");
        }),
        () => content.stopWatching(),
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
    dragHandlers: {
      onMouseDown: (event) => {
        const { held } = current;
        if (!held) return;
        if (!held.draggable()) {
          step(held, "refused");
          return;
        }
        held.from = { pageX: event.pageX, scrollLeft: held.element.scrollLeft };
        step(held, "pressed");
      },
      onMouseMove: (event) => {
        const { held } = current;
        if (!held?.drag.dragging) return;
        event.preventDefault();
        const walked = event.pageX - held.from.pageX;
        if (isADrag(walked)) step(held, "movedFar");
        held.element.scrollLeft = held.from.scrollLeft - walked;
      },
      onMouseUp: () => {
        current.held?.letGo();
      },
      onMouseLeave: () => {
        if (current.held) step(current.held, "left");
      },
    },
  };
}
