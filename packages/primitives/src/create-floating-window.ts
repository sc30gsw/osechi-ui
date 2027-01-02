import type { JSX } from "@solidjs/web";
import { flush, untrack } from "solid-js";
import { access, optionIfLoaded, undoneIfItThrows } from "#/src/internal-access.ts";
import { type Attach, createAttachment } from "#/src/internal-attachment.ts";
import {
  type BrowserCallback,
  branded,
  createElementValue,
  mapBrowserValue,
} from "#/src/internal-browser-value.ts";
import { createOwnedRun } from "#/src/internal-command.ts";
import { observe } from "#/src/internal-dom-observer.ts";
import {
  askedByKey,
  type FloatingWindowRoom,
  keptInRoom,
  movedTo,
  positionAsked,
} from "#/src/internal-floating-window-decisions.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { isElement, viewOf } from "#/src/internal-node.ts";
import { holdNativeGestures } from "#/src/internal-native-gesture-hold.ts";
import { pointOf } from "#/src/internal-point.ts";
import type {
  BrowserValue,
  FloatingWindowEdges,
  FloatingWindowPosition,
  MaybeAccessor,
  ReadOnce,
  RefSetter,
} from "#/src/types.ts";

/**
 * Each callback is read when it is called, and each option but `initialPosition` when it is used.
 * While one loads, the window has no place if it is `initialPosition` and no constraint if it is
 * one of the two constraint options. A press or an arrow key takes the default of any other.
 */
export type FloatingWindowOptions = {
  /** Where the window starts. The place its own styles give it when left out. */
  initialPosition?: ReadOnce<FloatingWindowEdges | undefined>;
  /** Whether the window stays inside the viewport. Default `false`. */
  constrainToViewport?: MaybeAccessor<boolean | undefined>;
  /**
   * How far it stays from the viewport's edges, with `constrainToViewport`, and where it starts on
   * an axis when its styles put it at no distance from either edge. Default `0`.
   */
  constrainOffset?: MaybeAccessor<number | undefined>;
  /**
   * Whether a press can start a drag and the arrow keys move the window. A drag that is going on
   * ends when it turns `false`. Default `true`.
   */
  enabled?: MaybeAccessor<boolean | undefined>;
  /** A selector of the parts inside the window that drag it. The whole window when left out. */
  dragHandleSelector?: MaybeAccessor<string | undefined>;
  /** A selector of the parts that do not drag it, such as `"button"`. */
  excludeDragHandleSelector?: MaybeAccessor<string | undefined>;
  /** The one axis a drag and the arrow keys move the window along. Both when left out. */
  axis?: MaybeAccessor<"x" | "y" | undefined>;
  /**
   * Called with the position when the window is first placed, on each move of a drag, at each arrow
   * key and `setPosition`, and when the window has to move to stay inside the viewport.
   */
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
  /**
   * Moves the window. An edge left out keeps its place. A call before the window has its first
   * place waits until it has one, also when the ref has no element yet. So does a call for an
   * element that takes the place of another, once the page shows it.
   */
  setPosition: (position: FloatingWindowEdges) => void;
  isDragging: BrowserValue<boolean>;
};

type Placed = { position: FloatingWindowPosition | undefined; dragging: boolean };

type Bounds = Pick<FloatingWindowRoom, "constrained" | "offset">;

const unplaced: Placed = Object.freeze({ position: undefined, dragging: false });

function pixels(length: string | undefined): number {
  return length?.endsWith("px") ? Number.parseFloat(length) : 0;
}

function viewportOf(root: Element): FloatingWindowRoom["viewport"] {
  return {
    width: root.clientWidth,
    height: root.clientHeight,
  };
}

const watchViewport: Attach<[element: Element, resized: () => void]> = (element, resized) =>
  disposeAll([
    watchEvents<Window, "resize">(viewOf(element) ?? window, ["resize"], resized),
    observe("ResizeObserver", element.ownerDocument.documentElement, undefined, resized),
  ]);

function roomOf(element: Element, bounds: Bounds): FloatingWindowRoom {
  return {
    viewport: viewportOf(element.ownerDocument.documentElement),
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

function placesBothAxes(edges: FloatingWindowEdges): boolean {
  return (edges.left ?? edges.right) !== undefined && (edges.top ?? edges.bottom) !== undefined;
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
 * Lets the user move the element its ref is on around the viewport, with the mouse, a finger or the
 * keyboard. Put `style` on the element after its own styles, and give it `position: fixed`. While
 * the element itself has the focus, an arrow key moves it by 10 pixels, and by 50 with Shift. With
 * Alt, Ctrl or Meta it is left to the browser. Give it `tabindex="0"`, a role and a name, so that
 * the keyboard reaches it (WCAG 2.1.1). `setPosition` moves it from code, as buttons do for a user
 * who cannot drag (WCAG 2.5.7).
 *
 * The window starts at `initialPosition`, or where its own styles put it, also when its element
 * takes the place of another in one update. With `constrainToViewport` it stays inside the
 * viewport, without the page's scrollbars, also when the viewport, the window or one of the two
 * constraint options changes. It hears a new size of the browser's window and of the page, so a
 * horizontal scrollbar that appears alone waits for the next move. A window larger than the
 * viewport shows its left and top edges.
 *
 * A press with the primary mouse button, or a touch, starts a drag, on `dragHandleSelector` and
 * outside `excludeDragHandleSelector`. A finger that drags does not scroll the page, no text is
 * selected, but in a field or in a closed shadow root inside, and the browser's own drag of
 * selected text, an image, a link or a `draggable` element does not start. Every event is read in
 * the capture phase, so a widget inside that stops them hides nothing: name it in
 * `excludeDragHandleSelector`.
 *
 * Nothing is placed on the server, while the page hydrates or while `initialPosition` loads, so
 * give the element styles that hold until then. A press during a drag is ignored. A drag also ends
 * when `enabled` turns `false`, when the element leaves the page with its branch and when the owner
 * is disposed, and each of these calls `onDragEnd` a microtask later.
 *
 * ```tsx
 * const { ref, style, isDragging } = createFloatingWindow({ initialPosition: { top: 20, left: 20 } });
 * return (
 *   <div ref={ref} tabindex="0" role="group" aria-label="Notes" style={{ position: "fixed", ...style() }}>
 *     Drag me, or press an arrow key
 *   </div>
 * );
 * ```
 */
export function createFloatingWindow<E extends HTMLElement = HTMLElement>(
  options?: FloatingWindowOptions,
): FloatingWindowReturn<E> {
  const initial: { edges?: FloatingWindowEdges } = {};
  const placement: {
    bounds: Bounds;
    given?: E;
    asked: FloatingWindowEdges[];
    wasPlaced?: true;
    borrowsPlace: boolean;
    window?: {
      element: E;
      tellPlace: () => void;
      keep: () => void;
      move: (edges: FloatingWindowEdges) => void;
      endLater: () => void;
    };
  } = { bounds: { constrained: false, offset: 0 }, asked: [], borrowsPlace: false };
  const whileOwned = createOwnedRun();
  createAttachment<Bounds>(
    (bounds) => {
      placement.bounds = bounds;
      placement.window?.keep();
      return () => undefined;
    },
    () => ({
      constrained: access(options?.constrainToViewport) ?? false,
      offset: access(options?.constrainOffset) ?? 0,
    }),
  );
  createAttachment<boolean>(
    (enabled) => {
      if (!enabled) placement.window?.endLater();
      return () => undefined;
    },
    () => access(options?.enabled) !== false,
  );
  const place = (
    element: E,
    deliver: (placed: Placed) => void,
    edges: FloatingWindowEdges,
  ): (() => void) => {
    const page = element.ownerDocument;
    const room = () => roomOf(element, placement.bounds);
    const state: {
      position: FloatingWindowPosition;
      drag:
        | { hold: FloatingWindowPosition; startTold: boolean; stopFollowing: () => void }
        | undefined;
    } = {
      position: firstPosition(element, edges, placement.bounds),
      drag: undefined,
    };
    const show = () => {
      deliver({ position: state.position, dragging: state.drag !== undefined });
    };
    const showThen = (tell: () => void) => {
      show();
      flush();
      if (placement.window?.element === element) untrack(tell);
    };
    const drag = (event: MouseEvent | TouchEvent) => {
      const point = pointOf(event);
      if (!state.drag || !point) return;
      if (event.cancelable) event.preventDefault();
      const axis = optionIfLoaded(() => options?.axis);
      const { hold } = state.drag;
      const asked = { x: point.x - hold.x, y: point.y - hold.y };
      const next = movedTo(state.position, asked, axis, room());
      state.position = next;
      showThen(() => options?.onPositionChange?.({ ...next }));
    };
    const tellStart = () => {
      if (!state.drag) return;
      state.drag.startTold = true;
      options?.onDragStart?.();
    };
    const drop = (): (() => void) => {
      const { drag } = state;
      if (!drag) return () => undefined;
      state.drag = undefined;
      drag.stopFollowing();
      show();
      return () => {
        if (drag.startTold) untrack(() => options?.onDragEnd?.());
      };
    };
    const end = () => {
      const tellEnd = drop();
      flush();
      tellEnd();
    };
    const endLater: BrowserCallback<[], void> = () => queueMicrotask(drop());
    const follow = (press: MouseEvent | TouchEvent) => {
      const [touched] = press.composedPath();
      return disposeAll([
        watchEvents(page, ["mousemove", "touchmove"], (event) => whileOwned(() => drag(event)), {
          passive: false,
        }),
        watchEvents(page, ["mouseup", "touchend", "touchcancel"], () => whileOwned(end)),
        watchEvents(touched, ["touchend", "touchcancel"], () => whileOwned(end)),
        holdNativeGestures(press),
      ]);
    };
    const start = (event: MouseEvent | TouchEvent) => {
      const point = pointOf(event);
      if (state.drag || !point || optionIfLoaded(() => options?.enabled) === false) return;
      const handles = optionIfLoaded(() => options?.dragHandleSelector);
      const excluded = optionIfLoaded(() => options?.excludeDragHandleSelector);
      if (!isHandle(element, event.target, handles, excluded)) return;
      const { left, top } = element.getBoundingClientRect();
      state.drag = {
        hold: { x: point.x - left, y: point.y - top },
        startTold: false,
        stopFollowing: follow(event),
      };
      showThen(tellStart);
    };
    const moveTo = (next: FloatingWindowPosition) => {
      state.position = next;
      show();
      untrack(() => options?.onPositionChange?.({ ...next }));
    };
    const keep = () => {
      const { x, y } = state.position;
      const next = keptInRoom(state.position, room());
      if (next.x !== x || next.y !== y) moveTo(next);
    };
    const move = (asked: FloatingWindowEdges) => {
      moveTo(positionAsked(asked, state.position, room()));
    };
    const step = (event: KeyboardEvent) => {
      const [focused] = event.composedPath();
      const asked = askedByKey(state.position, event);
      if (!asked || focused !== element) return;
      if (optionIfLoaded(() => options?.enabled) === false) return;
      event.preventDefault();
      moveTo(
        movedTo(
          state.position,
          asked,
          optionIfLoaded(() => options?.axis),
          room(),
        ),
      );
    };
    const tellPlace = () => moveTo(state.position);
    const keepWhileOwned = () => whileOwned(keep);
    placement.wasPlaced = true;
    placement.window = { element, tellPlace, keep, move, endLater };
    return disposeAll([
      watchEvents<Element, "mousedown">(element, ["mousedown"], (event) => {
        if (event.button === 0) whileOwned(() => start(event));
      }),
      watchEvents<Element, "touchstart">(
        element,
        ["touchstart"],
        (event) => whileOwned(() => start(event)),
        { passive: false },
      ),
      watchEvents<Element, "keydown">(element, ["keydown"], (event) =>
        whileOwned(() => step(event)),
      ),
      observe("ResizeObserver", element, undefined, keepWhileOwned),
      watchViewport(element, keepWhileOwned),
      () => {
        placement.window = undefined;
        if (placement.given === element) placement.given = undefined;
        endLater();
      },
    ]);
  };
  const waitsForAPlace = () => {
    const { given, window, wasPlaced } = placement;
    return !wasPlaced || (given?.isConnected && given !== window?.element);
  };
  const tellAndMoveAsAsked = () => {
    placement.window?.tellPlace();
    for (const asked of placement.asked.splice(0)) whileOwned(() => placement.window?.move(asked));
  };
  const [attach, placed] = createElementValue<E, Placed, FloatingWindowEdges>(
    unplaced,
    () => unplaced,
    (element, deliver, edges) => {
      if (!placement.borrowsPlace || placesBothAxes(edges)) {
        const letGo = place(element, deliver, edges);
        undoneIfItThrows(tellAndMoveAsAsked, letGo);
        if (!whileOwned(() => undefined)) letGo();
        return letGo;
      }
      const late: { letGo?: () => void; gone: boolean } = { gone: false };
      queueMicrotask(() => {
        if (late.gone) return;
        late.letGo = place(element, deliver, edges);
        tellAndMoveAsAsked();
      });
      return () => {
        late.gone = true;
        late.letGo?.();
        if (placement.given === element) placement.given = undefined;
      };
    },
    () => (initial.edges ??= access(options?.initialPosition) ?? {}),
  );
  return {
    ref: (element) => {
      if (placement.given !== element) {
        if (placement.wasPlaced) placement.asked = [];
        placement.borrowsPlace = untrack(placed).position !== undefined;
      }
      placement.given = element;
      attach(element);
    },
    style: mapBrowserValue(placed, styleOf),
    setPosition: (edges) =>
      whileOwned(() => {
        if (waitsForAPlace()) placement.asked.push(edges);
        else placement.window?.move(edges);
      }),
    isDragging: branded(() => placed().dragging),
  };
}
