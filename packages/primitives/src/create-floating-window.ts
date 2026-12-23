import type { JSX } from "@solidjs/web";
import { access, accessUntracked } from "#/src/internal-access.ts";
import { createAttachment } from "#/src/internal-attachment.ts";
import { createElementValue, mapBrowserValue } from "#/src/internal-browser-value.ts";
import { observe } from "#/src/internal-dom-observer.ts";
import {
  draggedTo,
  type FloatingWindowRoom,
  keptInRoom,
  positionAsked,
} from "#/src/internal-floating-window-decisions.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { isElement, viewOf } from "#/src/internal-node.ts";
import { holdNativeGestures } from "#/src/internal-native-gesture-hold.ts";
import type {
  BrowserValue,
  FloatingWindowEdges,
  FloatingWindowPosition,
  MaybeAccessor,
  ReadOnce,
  RefSetter,
} from "#/src/types.ts";

/** Each callback is read when it is called, and each option but `initialPosition` when it is used. */
export type FloatingWindowOptions = {
  /** Where the window starts. The place its own styles give it when left out. */
  initialPosition?: ReadOnce<FloatingWindowEdges | undefined>;
  /** Whether the window stays inside the viewport. Default `false`. */
  constrainToViewport?: MaybeAccessor<boolean | undefined>;
  /** How far it stays from the viewport's edges, with `constrainToViewport`. Default `0`. */
  constrainOffset?: MaybeAccessor<number | undefined>;
  /** Whether a press can start a drag. One that is going on goes on. Default `true`. */
  enabled?: MaybeAccessor<boolean | undefined>;
  /** A selector of the parts inside the window that drag it. The whole window when left out. */
  dragHandleSelector?: MaybeAccessor<string | undefined>;
  /** A selector of the parts that do not drag it, such as `"button"`. */
  excludeDragHandleSelector?: MaybeAccessor<string | undefined>;
  /** The one axis a drag moves the window along. Both when left out. */
  axis?: MaybeAccessor<"x" | "y" | undefined>;
  /** Called with the new position when a drag or `setPosition` moves the window. */
  onPositionChange?: (position: FloatingWindowPosition) => void;
  /** Called when a drag starts. */
  onDragStart?: () => void;
  /** Called when a drag ends. */
  onDragEnd?: () => void;
};

export type FloatingWindowReturn<E extends HTMLElement> = {
  ref: RefSetter<E>;
  /** `left`, `top`, `right` and `bottom` of the window, and nothing before it is placed. */
  style: BrowserValue<JSX.CSSProperties>;
  /** Moves the window. An edge left out keeps its place. */
  setPosition: (position: FloatingWindowEdges) => void;
  isDragging: BrowserValue<boolean>;
};

type Placed = { position: FloatingWindowPosition | undefined; dragging: boolean };

type Bounds = Pick<FloatingWindowRoom, "constrained" | "offset">;

const unplaced: Placed = Object.freeze({ position: undefined, dragging: false });

function pixels(length: string | undefined): number {
  return length?.endsWith("px") ? Number.parseFloat(length) : 0;
}

function roomOf(element: Element, bounds: Bounds): FloatingWindowRoom {
  return {
    viewport: {
      width: viewOf(element)?.innerWidth ?? 0,
      height: viewOf(element)?.innerHeight ?? 0,
    },
    size: element.getBoundingClientRect(),
    constrained: bounds.constrained,
    offset: bounds.offset,
  };
}

function firstPosition(
  element: Element,
  edges: FloatingWindowEdges,
  bounds: Bounds,
): FloatingWindowPosition {
  const room = roomOf(element, bounds);
  const styles = viewOf(element)?.getComputedStyle(element);
  const farEdges = {
    x: room.viewport.width - room.size.width - pixels(styles?.right),
    y: room.viewport.height - room.size.height - pixels(styles?.bottom),
  };
  const placedByStyles = {
    x: pixels(styles?.left) || farEdges.x || room.offset,
    y: pixels(styles?.top) || farEdges.y || room.offset,
  };
  return positionAsked(edges, placedByStyles, room);
}

type PlacedOnPage = Pick<MouseEvent, "clientX" | "clientY">;

function pointIn(place: PlacedOnPage | undefined): FloatingWindowPosition | undefined {
  return place && { x: place.clientX, y: place.clientY };
}

function pointOf(event: MouseEvent | TouchEvent): FloatingWindowPosition | undefined {
  return pointIn("touches" in event ? event.touches[0] : event);
}

function isHandle(
  element: Element,
  target: EventTarget | null,
  handles: string | undefined,
  excluded: string | undefined,
): boolean {
  if (!isElement(target) || (excluded && target.closest(excluded))) return false;
  if (!handles) return true;
  return [...element.querySelectorAll(handles)].some((handle) => handle.contains(target));
}

function styleOf(placed: Placed): JSX.CSSProperties {
  if (placed.position === undefined) return {};
  return {
    left: `${placed.position.x}px`,
    top: `${placed.position.y}px`,
    right: "unset",
    bottom: "unset",
  };
}

/**
 * Lets the user drag the element its ref is on around the viewport, with the mouse or a finger. Put
 * `style` on the element after its own styles, and give it `position: fixed`. `setPosition` moves it
 * from code, as buttons or arrow keys need, since a drag alone shuts out keyboard users (WCAG
 * 2.1.1 and 2.5.7).
 *
 * The window starts at `initialPosition`, or where its own styles put it. With `constrainToViewport`
 * a drag, `setPosition`, a change of the window's size and a change of the two constraint options
 * keep it inside the viewport; a change of the viewport's size waits for the next of those.
 * `onPositionChange` hears a drag and `setPosition`, and nothing else that moves it.
 *
 * A press with the primary mouse button, or a touch, starts a drag, on `dragHandleSelector` and
 * outside `excludeDragHandleSelector`. A finger that drags does not scroll the page, no text is
 * selected, but in a field, and the browser's own drag of selected text, an image, a link or a
 * `draggable` element does not start. Every event is read in the capture phase, so a widget inside
 * that stops them hides nothing: name it in `excludeDragHandleSelector`.
 *
 * Nothing is placed on the server or while the page hydrates, so give the element styles that hold
 * until then. When the element leaves the page with its branch, or the owner is disposed, a drag is
 * dropped and nothing is called.
 *
 * ```tsx
 * const { ref, style, isDragging } = createFloatingWindow({ initialPosition: { top: 20, left: 20 } });
 * return <div ref={ref} style={{ position: "fixed", ...style() }}>Drag me</div>;
 * ```
 */
export function createFloatingWindow<E extends HTMLElement = HTMLElement>(
  options?: FloatingWindowOptions,
): FloatingWindowReturn<E> {
  const edges = accessUntracked(options?.initialPosition) ?? {};
  const placement: {
    bounds: Bounds;
    keep?: () => void;
    move?: (edges: FloatingWindowEdges) => void;
  } = { bounds: { constrained: false, offset: 0 } };
  createAttachment<Bounds>(
    (bounds) => {
      placement.bounds = bounds;
      placement.keep?.();
      return () => undefined;
    },
    () => ({
      constrained: access(options?.constrainToViewport) ?? false,
      offset: access(options?.constrainOffset) ?? 0,
    }),
  );
  const [ref, placed] = createElementValue<E, Placed>(
    unplaced,
    () => unplaced,
    (element, deliver) => {
      const page = element.ownerDocument;
      const room = () => roomOf(element, placement.bounds);
      const state: {
        position: FloatingWindowPosition;
        hold: FloatingWindowPosition | undefined;
        stopFollowing: () => void;
      } = {
        position: firstPosition(element, edges, placement.bounds),
        hold: undefined,
        stopFollowing: () => undefined,
      };
      const show = () => {
        deliver({ position: state.position, dragging: state.hold !== undefined });
      };
      const moveTo = (position: FloatingWindowPosition) => {
        state.position = position;
        show();
        options?.onPositionChange?.({ ...position });
      };
      const drag = (event: MouseEvent | TouchEvent) => {
        const point = pointOf(event);
        const { hold, position } = state;
        if (!hold || !point) return;
        event.preventDefault();
        moveTo(draggedTo({ position, hold }, point, access(options?.axis), room()));
      };
      const drop = () => {
        state.hold = undefined;
        state.stopFollowing();
      };
      const end = () => {
        drop();
        show();
        options?.onDragEnd?.();
      };
      const follow = () =>
        disposeAll([
          watchEvents(page, ["mousemove", "touchmove"], drag, { passive: false }),
          watchEvents(page, ["mouseup", "touchend", "touchcancel"], end),
          holdNativeGestures(page),
        ]);
      const start = (event: MouseEvent | TouchEvent) => {
        const point = pointOf(event);
        if (!point || access(options?.enabled) === false) return;
        const handles = access(options?.dragHandleSelector);
        const excluded = access(options?.excludeDragHandleSelector);
        if (!isHandle(element, event.target, handles, excluded)) return;
        const { left, top } = element.getBoundingClientRect();
        if (!state.hold) state.stopFollowing = follow();
        state.hold = { x: point.x - left, y: point.y - top };
        show();
        options?.onDragStart?.();
      };
      const keep = () => {
        state.position = keptInRoom(state.position, room());
        show();
      };
      placement.keep = keep;
      placement.move = (asked) => moveTo(positionAsked(asked, state.position, room()));
      show();
      return disposeAll([
        watchEvents<Element, "mousedown">(element, ["mousedown"], (event) => {
          if (event.button === 0) start(event);
        }),
        watchEvents<Element, "touchstart">(element, ["touchstart"], start, { passive: false }),
        observe("ResizeObserver", element, undefined, keep),
        () => {
          placement.move = undefined;
          placement.keep = undefined;
          drop();
        },
      ]);
    },
  );
  return {
    ref,
    style: mapBrowserValue(placed, styleOf),
    setPosition: (edges) => placement.move?.(edges),
    isDragging: mapBrowserValue(placed, ({ dragging }) => dragging),
  };
}
