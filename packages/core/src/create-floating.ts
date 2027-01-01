import { createEffect, createMemo, createSignal, onCleanup, untrack } from "solid-js";
import { callEach } from "#/src/call-each.ts";
import { isOutOfView } from "#/src/is-out-of-view.ts";
import {
  applyOf,
  type FloatingMiddlewares,
  type FloatingRoom,
  flippingOf,
  roomOf,
  shiftingOf,
} from "#/src/floating-middlewares.ts";
import {
  type AnchoredAt,
  anchoredOffsets,
  type Placement,
  placementOf,
  type Rect,
  type Size,
} from "#/src/floating-placement.ts";
import {
  alignOf,
  type FloatingOffsets,
  type FloatingPosition,
  sideOf,
} from "#/src/floating-position.ts";
import { createFloatingTurns } from "#/src/floating-turns.ts";

export type FloatingPoint = { readonly x: number; readonly y: number };

type FloatingArrow = { readonly size: number; readonly offset: number };

type FloatingInput = {
  readonly opened: () => boolean;
  readonly rightToLeft: () => boolean;
  readonly position: () => FloatingPosition;
  readonly offset: () => number | FloatingOffsets;
  readonly middlewares: () => FloatingMiddlewares | undefined;
  readonly arrow: () => FloatingArrow | undefined;
  readonly asWideAsTarget: () => boolean;
  readonly keepsSide: () => boolean;
  readonly hidesDetached: () => boolean;
  readonly positionChanged: (position: FloatingPosition) => void;
};

type Placed = Pick<Placement, "position" | "room"> & { readonly rightToLeft: boolean };

type Kept = { readonly wanted: FloatingPosition; readonly position: FloatingPosition };

export type Floating = {
  readonly target: () => HTMLElement | undefined;
  readonly area: () => HTMLElement | undefined;
  readonly dropdown: () => HTMLElement | undefined;
  readonly setTarget: (element: HTMLElement) => void;
  readonly addArea: (element: HTMLElement) => () => void;
  readonly pointAt: (point: FloatingPoint) => void;
  readonly setTargetWithoutTrigger: (element: HTMLElement) => void;
  readonly setDropdown: (element: HTMLElement) => void;
  readonly position: () => FloatingPosition;
  readonly room: () => Size | undefined;
  readonly rightToLeft: () => boolean;
  readonly detached: () => boolean;
  readonly contentProps: () => AnchoredAt & {
    readonly anchor: HTMLElement | FloatingPoint | undefined;
    readonly collisionPadding: number;
    readonly arrowPadding: number;
  };
};

const placedByUsAlone = -100_000;

const pixels = (value: string) => Number.parseFloat(value) || 0;

function boxOf(element: Element): Rect {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}

export function sizeOf(element: HTMLElement, style = getComputedStyle(element)): Size {
  const [width, height] = [pixels(style.width), pixels(style.height)];
  const { offsetWidth, offsetHeight } = element;
  const isTheBorderBox = Math.round(width) === offsetWidth && Math.round(height) === offsetHeight;
  return isTheBorderBox ? { width, height } : { width: offsetWidth, height: offsetHeight };
}

function viewportNow(): Rect {
  const { clientWidth, clientHeight } = document.documentElement;
  const visual = window.visualViewport;
  return {
    x: visual?.offsetLeft ?? 0,
    y: visual?.offsetTop ?? 0,
    width: visual?.width ?? clientWidth,
    height: visual?.height ?? clientHeight,
  };
}

const sameRoom = (one: Size | undefined, other: Size | undefined) =>
  one?.width === other?.width && one?.height === other?.height;

const samePlace = (one: Placed, other: Placed) =>
  one.position === other.position &&
  one.rightToLeft === other.rightToLeft &&
  sameRoom(one.room, other.room);

function offsetsOf(offset: number | FloatingOffsets, arrow: FloatingArrow | undefined) {
  if (typeof offset === "number") {
    return { mainAxis: offset + (arrow === undefined ? 0 : arrow.size / 2), crossAxis: 0 };
  }
  const { mainAxis = 0, crossAxis = 0, alignmentAxis } = offset;
  return { mainAxis, crossAxis, alignmentAxis };
}

function boxAt(anchor: HTMLElement, at: FloatingPoint | undefined) {
  return at === undefined ? boxOf(anchor) : { ...at, width: 0, height: 0 };
}

export function createFloating(input: FloatingInput): Floating {
  const [target, setTargetElement] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const [areas, setAreas] = createSignal<readonly HTMLElement[]>([], { ownedWrite: true });
  const area = createMemo(() => areas().at(-1));
  const [point, setPoint] = createSignal<FloatingPoint | undefined>(undefined, {
    ownedWrite: true,
  });
  let isPointOfAnOldOpening = false;
  const forgetAnOldPoint = () => {
    if (isPointOfAnOldOpening && !disposed) setPoint(undefined);
  };
  const [anchor, setAnchor] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const [dropdown, setDropdown] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const [moved, setMoved] = createSignal<Placed | undefined>(undefined, { ownedWrite: true });
  const [seenOutOfView, setSeenOutOfView] = createSignal<boolean | undefined>(undefined, {
    ownedWrite: true,
  });
  const watched = createMemo(() => {
    const pointer = point();
    return input.opened() &&
      input.hidesDetached() &&
      pointer === undefined &&
      typeof IntersectionObserver !== "undefined"
      ? target()
      : undefined;
  });
  const detached = createMemo(() => {
    const element = watched();
    return (
      element !== undefined && (seenOutOfView() ?? (element.isConnected && isOutOfView(element)))
    );
  });
  const wanted = createMemo(() => {
    const { flip, shift, inline = false, size } = input.middlewares() ?? {};
    const arrow = input.arrow();
    const apply = applyOf(size);
    const keepsSide = input.keepsSide();
    return {
      position: input.position(),
      offset: offsetsOf(input.offset(), arrow),
      flip: flippingOf(flip, keepsSide),
      shift: shiftingOf(shift, input.asWideAsTarget()),
      inline,
      arrow: arrow && { size: arrow.size, padding: arrow.offset },
      room: roomOf(size),
      apply,
      keepsSide,
    };
  });

  const placed = (): Placed =>
    moved() ?? {
      position: wanted().position,
      room: undefined,
      rightToLeft: input.rightToLeft(),
    };

  let kept: Kept | undefined;
  let frame = 0;
  const turns = createFloatingTurns();
  let latest:
    | {
        readonly placed: Placed;
        readonly at: AnchoredAt;
        readonly applied: FloatingRoom | undefined;
      }
    | undefined;
  let reported = untrack(wanted).position;
  let published: Placed | undefined;
  let publishing = false;
  let disposed = false;
  onCleanup(() => {
    disposed = true;
    if (frame !== 0) cancelAnimationFrame(frame);
    turns.stop();
  });

  const keepSideSoon = (position: FloatingPosition) => {
    if (kept?.wanted === position || frame !== 0) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (latest === undefined || !untrack(input.opened)) return;
      const now = untrack(wanted);
      if (now.keepsSide) kept = { wanted: now.position, position: latest.placed.position };
    });
  };

  const publish = () => {
    publishing = false;
    if (disposed || latest === undefined) return;
    const { position } = latest.placed;
    const before = reported;
    reported = position;
    const differs = !samePlace(published ?? untrack(placed), latest.placed);
    if (differs) {
      published = latest.placed;
      setMoved(latest.placed);
    }
    const { applied } = latest;
    callEach([
      applied && (() => untrack(wanted).apply?.(applied)),
      before === position ? undefined : () => input.positionChanged(position),
    ]);
  };

  const anchorAt = (at: FloatingPoint | undefined) =>
    at === undefined ? (target() ?? area()) : (area() ?? target());

  const placedAt = () => {
    const { position } = wanted();
    return latest?.at ?? restingAt(position);
  };

  const place = (): AnchoredAt => {
    const now = wanted();
    const at = point();
    const [anchor, floating] = untrack(() => [anchorAt(at), dropdown()] as const);
    if (disposed || !anchor?.isConnected || !floating?.offsetWidth) return placedAt();
    const style = getComputedStyle(floating);
    const rightToLeft = style.direction === "rtl";
    const box = boxAt(anchor, at);
    const size = sizeOf(floating, style);
    const viewport = viewportNow();
    const side = latest?.placed.position;
    const sideWithoutTurns = () =>
      now.apply !== undefined &&
      turns.areSpentFor({ wanted: now.position, flip: now.flip, side, anchor: box, viewport, size })
        ? side
        : undefined;
    const held =
      now.keepsSide && kept?.wanted === now.position ? kept.position : sideWithoutTurns();
    const placement = placementOf({
      ...now,
      anchor: box,
      ...(now.inline && at === undefined && { lines: [...anchor.getClientRects()] }),
      size,
      inner: { width: floating.clientWidth, height: floating.clientHeight },
      viewport,
      position: held ?? now.position,
      flip: held === undefined ? now.flip : undefined,
      rightToLeft,
    });
    const offsets = anchoredOffsets({ anchor: box, size, rightToLeft }, placement);
    const { position, room, x, y } = placement;
    if (side !== position) turns.add();
    latest = {
      placed: { position, room: now.apply === undefined ? room : undefined, rightToLeft },
      at: offsets,
      applied: room && {
        availableWidth: room.width,
        availableHeight: room.height,
        placement: position,
        rects: { reference: box, floating: { x, y, ...size } },
        elements: { reference: anchor, floating },
      },
    };
    if (now.keepsSide) keepSideSoon(now.position);
    if (!publishing) {
      publishing = true;
      queueMicrotask(publish);
    }
    return offsets;
  };

  createEffect(input.opened, (opened, wasOpen) => {
    if (!opened) {
      isPointOfAnOldOpening ||= wasOpen === true;
      return;
    }
    kept = undefined;
    if (isPointOfAnOldOpening) queueMicrotask(forgetAnOldPoint);
  });

  createEffect(watched, (element) => {
    if (element === undefined) return;
    let isWatched = true;
    queueMicrotask(() => {
      if (isWatched) setSeenOutOfView(isOutOfView(element));
    });
    const observer = new IntersectionObserver((entries) => {
      setSeenOutOfView(entries.at(-1)?.isIntersecting === false);
    });
    observer.observe(element);
    return () => {
      isWatched = false;
      observer.disconnect();
      setSeenOutOfView(undefined);
    };
  });

  return {
    target,
    area,
    dropdown,
    setTarget: setTargetElement,
    setTargetWithoutTrigger: (element) => {
      setTargetElement(element);
      setAnchor(element);
    },
    addArea: (element) => {
      setAreas((held) => [...held, element]);
      return () => {
        setAreas((held) => held.filter((other) => other !== element));
      };
    },
    pointAt: (next) => {
      kept = undefined;
      isPointOfAnOldOpening = false;
      setPoint(next);
    },
    setDropdown,
    position: () => placed().position,
    room: () => placed().room,
    rightToLeft: () => placed().rightToLeft,
    detached,
    contentProps: () => ({
      get anchor() {
        const pointer = point();
        const besideAnAnchor = anchor();
        const besideATarget = target();
        return pointer ?? besideAnAnchor ?? (besideATarget === undefined ? area() : undefined);
      },
      get side() {
        return place().side;
      },
      get align() {
        return placedAt().align;
      },
      get sideOffset() {
        return placedAt().sideOffset;
      },
      get alignOffset() {
        return placedAt().alignOffset;
      },
      collisionPadding: placedByUsAlone,
      get arrowPadding() {
        const arrow = input.arrow();
        return arrow === undefined ? 0 : arrow.offset + arrow.size / 2;
      },
    }),
  };
}

function restingAt(position: FloatingPosition): AnchoredAt {
  return {
    side: sideOf(position),
    align: alignOf(position) ?? "center",
    sideOffset: 0,
    alignOffset: 0,
  };
}
