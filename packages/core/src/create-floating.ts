import { createIntersection } from "@osechi/primitives";
import { createEffect, createMemo, createSignal, onCleanup, untrack } from "solid-js";
import { type FloatingMiddlewares, paddingOf } from "#/src/floating-middlewares.ts";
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
  isVertical,
  sideOf,
} from "#/src/floating-position.ts";

export type FloatingArrow = { readonly size: number; readonly offset: number };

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
  readonly dropdown: () => HTMLElement | undefined;
  readonly setTarget: (element: HTMLElement) => void;
  readonly setDropdown: (element: HTMLElement) => void;
  readonly position: () => FloatingPosition;
  readonly room: () => Size | undefined;
  readonly rightToLeft: () => boolean;
  readonly detached: () => boolean;
  readonly contentProps: () => AnchoredAt & {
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

function sizeOf(element: HTMLElement, style: CSSStyleDeclaration): Size {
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

export function createFloating(input: FloatingInput): Floating {
  const [target, setTargetElement] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const [dropdown, setDropdown] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const [moved, setMoved] = createSignal<Placed | undefined>(undefined, { ownedWrite: true });
  const intersection = createIntersection();
  const wanted = createMemo(() => {
    const { flip = true, shift = true, inline = false, size } = input.middlewares() ?? {};
    const arrow = input.arrow();
    const asWideAsTarget = input.asWideAsTarget();
    const keepsSide = input.keepsSide();
    const shifts = paddingOf(shift, 5);
    return {
      position: input.position(),
      offset: offsetsOf(input.offset(), arrow),
      flip: paddingOf(flip, 0),
      shift: shifts && {
        ...shifts,
        along: (side: Parameters<typeof isVertical>[0]) => !(asWideAsTarget && isVertical(side)),
      },
      inline,
      arrow: arrow && { size: arrow.size, padding: arrow.offset },
      room: paddingOf(size, 0),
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
  let latest: { readonly placed: Placed; readonly at: AnchoredAt } | undefined;
  let reported: FloatingPosition | undefined;
  let published: Placed | undefined;
  let publishing = false;
  let disposed = false;
  onCleanup(() => {
    disposed = true;
    if (frame !== 0) cancelAnimationFrame(frame);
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
    const before = reported ?? untrack(wanted).position;
    reported = position;
    const differs = !samePlace(published ?? untrack(placed), latest.placed);
    if (differs) {
      published = latest.placed;
      setMoved(latest.placed);
    }
    if (before !== position) input.positionChanged(position);
  };

  const place = (): AnchoredAt => {
    const now = wanted();
    const [anchor, floating] = untrack(() => [target(), dropdown()] as const);
    if (disposed || !anchor?.isConnected || !floating?.offsetWidth) {
      return latest?.at ?? restingAt(now.position);
    }
    const style = getComputedStyle(floating);
    const rightToLeft = style.direction === "rtl";
    const box = boxOf(anchor);
    const size = sizeOf(floating, style);
    const held = now.keepsSide && kept?.wanted === now.position ? kept.position : undefined;
    const placement = placementOf({
      ...now,
      anchor: box,
      ...(now.inline && { lines: [...anchor.getClientRects()] }),
      size,
      inner: { width: floating.clientWidth, height: floating.clientHeight },
      viewport: viewportNow(),
      position: held ?? now.position,
      flip:
        held === undefined && now.flip
          ? { ...now.flip, fallback: now.keepsSide ? "wanted" : "best-fit" }
          : undefined,
      rightToLeft,
    });
    const at = anchoredOffsets({ anchor: box, size, rightToLeft }, placement);
    latest = {
      placed: { position: placement.position, room: placement.room, rightToLeft },
      at,
    };
    if (now.keepsSide) keepSideSoon(now.position);
    if (!publishing) {
      publishing = true;
      queueMicrotask(publish);
    }
    return at;
  };

  createEffect(input.opened, (opened) => {
    if (!opened) return;
    kept = undefined;
  });

  return {
    target,
    dropdown,
    setTarget: (element) => {
      setTargetElement(element);
      intersection.ref(element);
    },
    setDropdown,
    position: () => placed().position,
    room: () => placed().room,
    rightToLeft: () => placed().rightToLeft,
    detached: () =>
      input.opened() && input.hidesDetached() && intersection.entry()?.isIntersecting === false,
    contentProps: () => ({
      get side() {
        return place().side;
      },
      get align() {
        return place().align;
      },
      get sideOffset() {
        return place().sideOffset;
      },
      get alignOffset() {
        return place().alignOffset;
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
