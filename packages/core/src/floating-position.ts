import type { Direction } from "#/src/direction.tsx";

export type FloatingSide = "top" | "right" | "bottom" | "left";

export type FloatingAlign = "start" | "end";

/** @public */
export type FloatingPosition = FloatingSide | `${FloatingSide}-${FloatingAlign}`;

/** @public */
export type FloatingOffsets = {
  /** Pixels between the target and the dropdown. */
  mainAxis?: number;
  /** Pixels along the side of the target. */
  crossAxis?: number;
  /** Takes the place of `crossAxis` on an aligned position, and points away from its end: a positive value moves a `start` one towards the end and an `end` one towards the start. */
  alignmentAxis?: number | null;
};

const opposite = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
} as const satisfies Record<FloatingSide, FloatingSide>;

export function oppositeOf(side: FloatingSide): FloatingSide {
  return opposite[side];
}

export function sideOf(position: FloatingPosition): FloatingSide {
  return position.split("-")[0] as FloatingSide;
}

export function alignOf(position: FloatingPosition): FloatingAlign | undefined {
  return position.split("-")[1] as FloatingAlign | undefined;
}

export function positionOf(side: FloatingSide, align: FloatingAlign | undefined): FloatingPosition {
  return align === undefined ? side : `${side}-${align}`;
}

export function isVertical(side: FloatingSide): boolean {
  return side === "top" || side === "bottom";
}

export function positionIn(direction: Direction, position: FloatingPosition): FloatingPosition {
  const side = sideOf(position);
  if (direction === "ltr" || isVertical(side)) return position;
  return positionOf(oppositeOf(side), alignOf(position));
}
