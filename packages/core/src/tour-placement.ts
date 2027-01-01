import { type FloatingPosition, isVertical, positionIn, sideOf } from "#/src/floating-position.ts";
import { type Placement, placementOf, type Rect, type Size } from "#/src/floating-placement.ts";
import type { Direction } from "#/src/direction.tsx";

/** @public */
export type TourPosition = FloatingPosition | "center";

type Wanted = {
  readonly anchor: Rect | undefined;
  readonly size: Size;
  readonly position: TourPosition;
  readonly direction: Direction;
};

type Point = { readonly x: number; readonly y: number };

const fromTheEdge = 8;
const fromTheTarget = 12;
const noEdges = { top: 0, right: 0, bottom: 0, left: 0 } as const;

function page(): Rect {
  const { clientWidth, clientHeight } = document.documentElement;
  return { x: 0, y: 0, width: clientWidth, height: clientHeight };
}

const middleOf = (box: Rect, { width, height }: Size): Point => ({
  x: box.x + (box.width - width) / 2,
  y: box.y + (box.height - height) / 2,
});

const kept = (at: number, size: number, room: number) =>
  Math.max(fromTheEdge, Math.min(at, room - size - fromTheEdge));

function beside(wanted: Wanted, anchor: Rect, position: FloatingPosition): Placement {
  const placed = positionIn(wanted.direction, position);
  return placementOf({
    anchor,
    size: wanted.size,
    inner: wanted.size,
    viewport: page(),
    position: placed,
    offset: { mainAxis: fromTheTarget, crossAxis: 0 },
    flip: {
      padding: noEdges,
      mainAxis: true,
      crossAxis: true,
      fallbacks: undefined,
      acrossFrom: isVertical(sideOf(placed)) ? "none" : "end",
      flipsAlignment: true,
      otherwise: "bestFit",
    },
    rightToLeft: wanted.direction === "rtl",
  });
}

export function tooltipPlaceOf(wanted: Wanted): Point {
  const { anchor, position, size } = wanted;
  const view = page();
  if (anchor === undefined) return middleOf(view, size);
  const { x, y } =
    position === "center" ? middleOf(anchor, size) : beside(wanted, anchor, position);
  return { x: kept(x, size.width, view.width), y: kept(y, size.height, view.height) };
}

type BeaconPlace = {
  readonly position: FloatingPosition;
  readonly offset: { readonly mainAxis: number; readonly crossAxis: number };
};

export function beaconPlaceOf(
  { position, offset }: BeaconPlace,
  wanted: Pick<Wanted, "size" | "direction"> & { readonly anchor: Rect },
): Point {
  const { x, y } = placementOf({
    ...wanted,
    inner: wanted.size,
    viewport: page(),
    position: positionIn(wanted.direction, position),
    offset,
    rightToLeft: wanted.direction === "rtl",
  });
  return { x, y };
}
