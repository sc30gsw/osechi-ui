import { expect, test } from "vite-plus/test";
import {
  type FloatingArrowPosition,
  floatingArrowStyle,
  mergedCornerStyle,
} from "#/src/floating-arrow.ts";
import type { FloatingPosition } from "#/src/floating-position.ts";

const arrow = (
  position: FloatingPosition,
  arrowPosition: FloatingArrowPosition,
  rightToLeft = false,
) => ({ position, arrowPosition, rightToLeft, size: 10, offset: 7, radius: 3 });

const box = { width: "10px", height: "10px", position: "absolute" };

const halfOutside = [
  [
    "top",
    {
      bottom: "-5px",
      "border-bottom-right-radius": "3px",
      "border-top-color": "transparent",
      "border-left-color": "transparent",
      "clip-path": "polygon(0 100%, 100% 100%, 100% 0)",
    },
  ],
  [
    "right",
    {
      left: "-5px",
      "border-bottom-left-radius": "3px",
      "border-top-color": "transparent",
      "border-right-color": "transparent",
      "clip-path": "polygon(0 100%, 0 0, 100% 100%)",
    },
  ],
  [
    "bottom",
    {
      top: "-5px",
      "border-top-left-radius": "3px",
      "border-bottom-color": "transparent",
      "border-right-color": "transparent",
      "clip-path": "polygon(0 100%, 0 0, 100% 0)",
    },
  ],
  [
    "left",
    {
      right: "-5px",
      "border-top-right-radius": "3px",
      "border-bottom-color": "transparent",
      "border-left-color": "transparent",
      "clip-path": "polygon(100% 0, 0 0, 100% 100%)",
    },
  ],
] as const;

test.each(halfOutside)(
  "the arrow of a panel on the %s is a turned square whose outer half shows",
  (side, look) => {
    const middle = side === "top" || side === "bottom" ? "left" : "top";
    const shown = { ...box, ...look, transform: "rotate(45deg)" };
    const atTheMiddle = { ...shown, [middle]: "calc(var(--arrow-offset) - 5px)" };
    for (const arrowPosition of ["side", "center", "merge"] as const) {
      expect(floatingArrowStyle(arrow(side, arrowPosition))).toEqual(atTheMiddle);
      expect(mergedCornerStyle(arrow(side, arrowPosition))).toEqual({});
    }
    expect(floatingArrowStyle(arrow(`${side}-start`, "center"))).toEqual(atTheMiddle);
    expect(floatingArrowStyle(arrow(`${side}-end`, "side"))).toEqual({
      ...shown,
      [middle === "left" ? "right" : "bottom"]: "7px",
    });
  },
);

const without = {
  "top-left": "polygon(100% 0%, 0% 100%, 100% 100%)",
  "top-right": "polygon(0% 0%, 0% 100%, 100% 100%)",
  "bottom-left": "polygon(0% 0%, 100% 0%, 100% 100%)",
  "bottom-right": "polygon(0% 0%, 100% 0%, 0% 100%)",
} as const;

test.each([
  ["top-start", "ltr", "bottom", "left", "bottom-right"],
  ["top-end", "ltr", "bottom", "right", "bottom-left"],
  ["top-start", "rtl", "bottom", "right", "bottom-left"],
  ["top-end", "rtl", "bottom", "left", "bottom-right"],
  ["bottom-start", "ltr", "top", "left", "top-right"],
  ["bottom-end", "ltr", "top", "right", "top-left"],
  ["bottom-start", "rtl", "top", "right", "top-left"],
  ["bottom-end", "rtl", "top", "left", "top-right"],
  ["left-start", "ltr", "right", "top", "bottom-right"],
  ["left-end", "ltr", "right", "bottom", "top-right"],
  ["left-start", "rtl", "right", "top", "bottom-right"],
  ["left-end", "rtl", "right", "bottom", "top-right"],
  ["right-start", "ltr", "left", "top", "bottom-left"],
  ["right-end", "ltr", "left", "bottom", "top-left"],
  ["right-start", "rtl", "left", "top", "bottom-left"],
  ["right-end", "rtl", "left", "bottom", "top-left"],
] as const)(
  "on %s in %s a merged arrow lies outside the %s edge at the %s corner, as a triangle without its %s",
  (position, direction, towardsTheTarget, edge, missing) => {
    const rightToLeft = direction === "rtl";
    const corner =
      edge === "left" || edge === "right"
        ? `${towardsTheTarget}-${edge}`
        : `${edge}-${towardsTheTarget}`;
    expect(floatingArrowStyle(arrow(position, "merge", rightToLeft))).toEqual({
      ...box,
      [towardsTheTarget]: "-10px",
      [edge]: "0",
      "clip-path": without[missing],
    });
    expect(mergedCornerStyle(arrow(position, "merge", rightToLeft))).toEqual({
      [`border-${corner}-radius`]: "0",
    });
    expect(floatingArrowStyle(arrow(position, "side", rightToLeft))).toMatchObject({
      [edge]: "7px",
    });
    expect(mergedCornerStyle(arrow(position, "side", rightToLeft))).toEqual({});
  },
);
