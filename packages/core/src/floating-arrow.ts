import type { JSX } from "@solidjs/web";
import {
  alignOf,
  type FloatingAlign,
  type FloatingPosition,
  type FloatingSide,
  isVertical,
  oppositeOf,
  sideOf,
} from "#/src/floating-position.ts";

/** @public */
export type FloatingArrowPosition = "center" | "side" | "merge";

type ArrowInput = {
  readonly position: FloatingPosition;
  readonly arrowPosition: FloatingArrowPosition;
  readonly size: number;
  readonly offset: number;
  readonly radius: number;
  readonly rightToLeft: boolean;
};

type Corner = `${"top" | "bottom"}-${"left" | "right"}`;

const tip = {
  top: "bottom-right",
  right: "bottom-left",
  bottom: "top-left",
  left: "top-right",
} as const satisfies Record<FloatingSide, Corner>;

const halfOutside = {
  top: "polygon(0 100%, 100% 100%, 100% 0)",
  right: "polygon(0 100%, 0 0, 100% 100%)",
  bottom: "polygon(0 100%, 0 0, 100% 0)",
  left: "polygon(100% 0, 0 0, 100% 100%)",
} as const satisfies Record<FloatingSide, string>;

const triangleWithout = {
  "top-left": "polygon(100% 0%, 0% 100%, 100% 100%)",
  "top-right": "polygon(0% 0%, 0% 100%, 100% 100%)",
  "bottom-left": "polygon(0% 0%, 100% 0%, 100% 100%)",
  "bottom-right": "polygon(0% 0%, 100% 0%, 0% 100%)",
} as const satisfies Record<Corner, string>;

function edgeAt(side: FloatingSide, align: FloatingAlign, rightToLeft: boolean): FloatingSide {
  if (!isVertical(side)) return align === "start" ? "top" : "bottom";
  return (align === "start") === rightToLeft ? "right" : "left";
}

const cornerOf = (one: FloatingSide, other: FloatingSide): Corner =>
  isVertical(one)
    ? `${one as "top" | "bottom"}-${other as "left" | "right"}`
    : `${other as "top" | "bottom"}-${one as "left" | "right"}`;

function mergedStyle(input: ArrowInput, align: FloatingAlign): JSX.CSSProperties {
  const side = sideOf(input.position);
  const towardsTheTarget = oppositeOf(side);
  const edge = edgeAt(side, align, input.rightToLeft);
  return {
    [towardsTheTarget]: `${-input.size}px`,
    [edge]: "0",
    "clip-path": triangleWithout[cornerOf(towardsTheTarget, oppositeOf(edge))],
  };
}

function alongTheSide(input: ArrowInput): JSX.CSSProperties {
  const side = sideOf(input.position);
  const align = alignOf(input.position);
  if (align !== undefined && input.arrowPosition !== "center") {
    return { [edgeAt(side, align, input.rightToLeft)]: `${input.offset}px` };
  }
  return {
    [isVertical(side) ? "left" : "top"]: `calc(var(--arrow-offset) - ${input.size / 2}px)`,
  };
}

export function floatingArrowStyle(input: ArrowInput): JSX.CSSProperties {
  const box = {
    width: `${input.size}px`,
    height: `${input.size}px`,
    position: "absolute",
  } as const;
  const align = alignOf(input.position);
  if (input.arrowPosition === "merge" && align !== undefined) {
    return { ...box, ...mergedStyle(input, align) };
  }
  const side = sideOf(input.position);
  const [vertical, horizontal] = tip[side].split("-");
  return {
    ...box,
    ...alongTheSide(input),
    [oppositeOf(side)]: `${-input.size / 2}px`,
    [`border-${tip[side]}-radius`]: `${input.radius}px`,
    [`border-${vertical === "top" ? "bottom" : "top"}-color`]: "transparent",
    [`border-${horizontal === "left" ? "right" : "left"}-color`]: "transparent",
    transform: "rotate(45deg)",
    "clip-path": halfOutside[side],
  };
}

export function mergedCornerStyle({
  position,
  arrowPosition,
  rightToLeft,
}: Pick<ArrowInput, "position" | "arrowPosition" | "rightToLeft">): JSX.CSSProperties {
  const align = alignOf(position);
  if (arrowPosition !== "merge" || align === undefined) return {};
  const side = sideOf(position);
  const corner = cornerOf(oppositeOf(side), edgeAt(side, align, rightToLeft));
  return { [`border-${corner}-radius`]: "0" };
}
