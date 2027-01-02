import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, flush, untrack } from "solid-js";
import {
  axisOf,
  canPullFrom,
  closesToward,
  type Edge,
  placeOf,
} from "#/src/drawer-gesture-target.ts";
import { cssRestOf, largestOf, restOf, type DrawerSnapPoint } from "#/src/drawer-snap-points.ts";
import { openedIn } from "#/src/modal-base.ts";
import { type SwipeMove, swipeEnd, swipeMoved, swipeStart } from "#/src/drawer-states.ts";

type DrawerSwipeProps = {
  readonly opened: boolean;
  readonly withSwipe: boolean;
  readonly swipeThreshold: number;
  readonly snapPoints?: readonly DrawerSnapPoint[];
  readonly activeSnapPoint?: DrawerSnapPoint;
  readonly defaultActiveSnapPoint?: DrawerSnapPoint;
  readonly onSnapPointChange?: (point: DrawerSnapPoint) => void;
};

type DrawerSwipeInput = {
  readonly props: DrawerSwipeProps;
  readonly edge: () => Edge;
  readonly swipedAway: () => void;
};

type Pulled = { readonly dragging: boolean; readonly offset: number; readonly progress: number };

export type DrawerSwipe = {
  readonly setContent: (element: HTMLElement) => void;
  readonly setHandle: (element: HTMLElement) => void;
  readonly snaps: () => boolean;
  readonly dragging: () => boolean;
  readonly progress: () => number;
  readonly style: () => JSX.CSSProperties;
};

function movesASelection(event: PointerEvent, element: HTMLElement): boolean {
  const selection = getSelection();
  return (
    event.pointerType !== "mouse" &&
    selection?.isCollapsed === false &&
    element.contains(selection.anchorNode)
  );
}

function swallowTheNextClick() {
  const swallowed = new AbortController();
  const swallow = (click: MouseEvent) => {
    click.preventDefault();
    click.stopImmediatePropagation();
  };
  window.addEventListener("click", swallow, { capture: true, signal: swallowed.signal });
  setTimeout(() => swallowed.abort());
}

export function createDrawerSwipe({ props, edge, swipedAway }: DrawerSwipeInput): DrawerSwipe {
  const [content, setContent] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const opened = createMemo(() => openedIn(props));
  const [pulled, setPulled] = createSignal<Pulled | undefined>((last) =>
    opened() ? undefined : last,
  );
  const [chosen, setChosen] = createSignal<DrawerSnapPoint | undefined>((last) =>
    opened() ? untrack(() => props.defaultActiveSnapPoint) : last,
  );
  const points = () => props.snapPoints ?? [];
  const snaps = () => points().length > 0;
  const active = () => props.activeSnapPoint ?? chosen();
  const enabled = () => opened() && props.withSwipe;

  let handle: HTMLElement | undefined;
  let gesture: { readonly pointer: number; readonly gone: AbortController } | undefined;
  const letGo = () => {
    gesture?.gone.abort();
    gesture = undefined;
  };

  const begin = (event: PointerEvent, element: HTMLElement, atOnce: boolean) => {
    const from = untrack(() => ({ edge: edge(), snaps: snaps(), points: points() }));
    const placed = () => placeOf(element, from.edge, from.snaps);
    let place = placed();
    const [towardX, towardY] = closesToward[from.edge];
    const gone = new AbortController();
    gesture = { pointer: event.pointerId, gone };
    let last: SwipeMove | undefined;
    let before = { toward: 0, at: event.timeStamp };
    const show = (move: SwipeMove, dragging = true) => {
      const way = place.size - place.offset;
      const progress = way > 0 ? Math.min(1, Math.max(0, move.offset - place.offset) / way) : 0;
      setPulled({ dragging, offset: move.offset, progress });
    };
    const start = () => {
      last = { offset: Math.max(0, place.offset + before.toward), at: before.at, speed: 0 };
      getSelection()?.removeAllRanges();
      show(last);
    };
    const travelled = (now: { readonly clientX: number; readonly clientY: number }) => {
      const x = now.clientX - event.clientX;
      const y = now.clientY - event.clientY;
      return {
        toward: x * towardX + y * towardY,
        across: axisOf(from.edge) === "y" ? x : y,
      };
    };
    const moved = (move: PointerEvent) => {
      if (move.pointerId !== event.pointerId) return;
      if (move.pointerType === "mouse" && move.buttons === 0) return cancelled(move);
      const { toward, across } = travelled(move);
      if (last === undefined) {
        place = placed();
        const next = swipeStart(toward, across, place.offset > 0);
        if (next === "gives-up") letGo();
        if (next !== "starts") {
          before = { toward, at: move.timeStamp };
          return;
        }
        start();
      }
      if (last === undefined) return;
      last = swipeMoved(last, place.offset, toward, move.timeStamp);
      show(last);
    };
    const cancelled = (cancel: PointerEvent) => {
      if (cancel.pointerId !== event.pointerId) return;
      letGo();
      if (last !== undefined) setPulled(undefined);
    };
    const released = (release: PointerEvent) => {
      if (release.pointerId !== event.pointerId) return;
      letGo();
      if (last === undefined) return;
      try {
        settled(last, release.timeStamp);
      } finally {
        swallowTheNextClick();
      }
    };
    const settled = (move: SwipeMove, releasedAt: number) => {
      const { size } = place;
      const threshold = untrack(() => props.swipeThreshold);
      const snapPoints = from.snaps ? from.points : undefined;
      const end = swipeEnd(move, releasedAt, { size, threshold, snapPoints });
      if (end.closes) {
        show(move, false);
        flush();
        try {
          swipedAway();
        } finally {
          flush();
          if (untrack(opened)) setPulled(undefined);
        }
        return;
      }
      setPulled(undefined);
      const { snapPoint } = end;
      const before = untrack(active) ?? largestOf(from.points, size);
      if (snapPoint === undefined || before === undefined) return;
      if (restOf(snapPoint, size) === restOf(before, size)) return;
      setChosen(() => snapPoint);
      if (untrack(() => props.activeSnapPoint) === undefined) flush();
      untrack(() => props.onSnapPointChange)?.(snapPoint);
    };
    const keepsThePageStill = (touch: TouchEvent) => {
      const finger = touch.touches[0];
      if (finger === undefined || !touch.cancelable) return;
      const { toward, across } = travelled(finger);
      const pullsTheDrawer = toward > 0 || (place.offset > 0 && toward < 0);
      if (last !== undefined || (pullsTheDrawer && Math.abs(toward) >= Math.abs(across))) {
        touch.preventDefault();
      }
    };
    const { signal } = gone;
    window.addEventListener("pointermove", moved, { signal });
    window.addEventListener("pointerup", released, { signal });
    window.addEventListener("pointercancel", cancelled, { signal });
    element.addEventListener("touchmove", keepsThePageStill, { signal, passive: false });
    if (atOnce) start();
  };

  const takesAPress = (event: PointerEvent) =>
    gesture === undefined && event.button === 0 && event.isPrimary && untrack(enabled);

  const pulls = createMemo(() => (enabled() ? content() : undefined));
  createEffect(pulls, (element) => {
    if (element === undefined) return;
    const pressed = (event: PointerEvent) => {
      if (event.defaultPrevented || !takesAPress(event)) return;
      if (event.target instanceof Node && handle?.contains(event.target)) {
        begin(event, element, true);
      } else if (!movesASelection(event, element) && canPullFrom(element, event, untrack(edge))) {
        begin(event, element, false);
      }
    };
    element.addEventListener("pointerdown", pressed);
    return () => {
      element.removeEventListener("pointerdown", pressed);
      if (gesture === undefined) return;
      letGo();
      if (untrack(opened)) setPulled(undefined);
    };
  });

  const rest = () => {
    const point = active();
    const rests = (point === undefined ? points() : [point]).map((each) =>
      cssRestOf(each, "var(--drawer-extent)"),
    );
    return rests.length === 1 ? rests[0] : `min(${rests.join(", ")})`;
  };

  return {
    setContent,
    setHandle: (element) => {
      handle = element;
    },
    snaps,
    dragging: () => opened() && pulled()?.dragging === true,
    progress: () => pulled()?.progress ?? 0,
    style: () => {
      const offset = pulled()?.offset;
      if (snaps()) return { "--drawer-rest": offset === undefined ? rest() : `${offset}px` };
      const [x, y] = closesToward[edge()];
      return {
        "--drawer-pull": `${(offset ?? 0) * x}px ${(offset ?? 0) * y}px`,
      };
    },
  };
}
