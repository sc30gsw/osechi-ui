import { expect, test } from "vite-plus/test";
import {
  type FloatingMiddlewares,
  flippingOf,
  roomOf,
  shiftingOf,
} from "#/src/floating-middlewares.ts";
import { placementOf, type Rect, type Size, type Wanted } from "#/src/floating-placement.ts";
import type { FloatingPosition } from "#/src/floating-position.ts";

type Box = readonly [x: number, y: number, width: number, height: number];

type Placed = {
  readonly says: string;
  readonly target: readonly Box[];
  readonly size: readonly [width: number, height: number];
  readonly position: FloatingPosition;
  readonly offset?: Wanted["offset"];
  readonly middlewares: FloatingMiddlewares;
  readonly arrow?: Wanted["arrow"];
  readonly asWideAsTarget?: boolean;
  readonly keepsSide?: boolean;
  readonly rightToLeft?: boolean;
  readonly place: readonly [position: FloatingPosition, x: number, y: number];
  readonly room?: Size;
};

const placedByReference: readonly Placed[] = [
  {
    says: "left-start, beside two lines, with an arrow, no shift, size",
    target: [
      [380, 241, 50, 20],
      [390, 221, 50, 20],
    ],
    size: [100, 300],
    position: "left-start",
    middlewares: { shift: false, size: true },
    arrow: { size: 10, padding: 10 },
    place: ["left-end", 280, -34],
    room: { width: 370, height: 246 },
  },
  {
    says: "left-start, beside three lines, with an offset along it, with an arrow, no shift, size",
    target: [
      [50, 240, 70, 20],
      [70, 230, 70, 20],
      [50, 250, 60, 20],
    ],
    size: [200, 40],
    position: "left-start",
    offset: { mainAxis: 0, crossAxis: 0, alignmentAxis: 10 },
    middlewares: { shift: false, size: { padding: 20 } },
    arrow: { size: 6, padding: 20 },
    place: ["right-start", 140, 240],
    room: { width: 350, height: 160 },
  },
  {
    says: "bottom-end, beside two lines, from right to left, no shift, size",
    target: [
      [244, 312, 70, 20],
      [244, 331, 80, 20],
    ],
    size: [320, 60],
    position: "bottom-end",
    middlewares: { shift: false, size: true },
    rightToLeft: true,
    place: ["bottom-start", 4, 351],
    room: { width: 314, height: 69 },
  },
  {
    says: "top, beside two lines, from right to left, with an offset along it, no shift, size",
    target: [
      [40, 240, 30, 20],
      [50, 200, 80, 20],
    ],
    size: [20, 200],
    position: "top",
    offset: { mainAxis: 0, crossAxis: -10, alignmentAxis: 0 },
    middlewares: { shift: false, size: { padding: 10 } },
    rightToLeft: true,
    place: ["top", 90, 0],
    room: { width: 160, height: 170 },
  },
  {
    says: "right-start, beside two lines, with an offset along it, with an arrow, size",
    target: [
      [7, 368, 80, 20],
      [7, 348, 20, 20],
    ],
    size: [100, 200],
    position: "right-start",
    offset: { mainAxis: 0, crossAxis: 0, alignmentAxis: 9 },
    middlewares: { size: { padding: 19 } },
    arrow: { size: 6, padding: 9 },
    place: ["right-end", 87, 190],
    room: { width: 404, height: 362 },
  },
  {
    says: "left-start, from right to left, flip mainAxis and crossAxis and fallbackAxisSideDirection",
    target: [[200, 200, 100, 100]],
    size: [300, 300],
    position: "left-start",
    middlewares: {
      flip: { mainAxis: false, crossAxis: "alignment", fallbackAxisSideDirection: "end" },
    },
    rightToLeft: true,
    place: ["bottom-end", 200, 300],
  },
  {
    says: "top, as wide as its target, that may change its side, flip fallbackAxisSideDirection, size",
    target: [[300, 100, 40, 40]],
    size: [300, 400],
    position: "top",
    middlewares: { flip: { fallbackAxisSideDirection: "start" }, size: true },
    asWideAsTarget: true,
    keepsSide: false,
    place: ["bottom", 170, 140],
    room: { width: 340, height: 280 },
  },
  {
    says: "top, that may change its side, flip fallbackPlacements",
    target: [[300, 300, 40, 100]],
    size: [300, 400],
    position: "top",
    middlewares: { flip: { fallbackPlacements: ["left-end", "top-end"] } },
    keepsSide: false,
    place: ["left-end", 0, 25],
  },
  {
    says: "left-start, with an arrow, shift crossAxis",
    target: [[200, 200, 100, 20]],
    size: [240, 40],
    position: "left-start",
    middlewares: { shift: { crossAxis: true } },
    arrow: { size: 14, padding: 20 },
    place: ["left-start", 15, 191],
  },
  {
    says: "left, with an offset along it, with an arrow, no shift, size",
    target: [[400, 300, 100, 40]],
    size: [100, 80],
    position: "left",
    offset: { mainAxis: 0, crossAxis: -19 },
    middlewares: { shift: false, size: {} },
    arrow: { size: 24, padding: 18 },
    place: ["left", 300, 261],
    room: { width: 390, height: 238 },
  },
  {
    says: "bottom-end, with an offset along it, with an arrow, flip flipAlignment, no shift, size",
    target: [[200, 300, 18, 20]],
    size: [200, 200],
    position: "bottom-end",
    offset: { mainAxis: 0, crossAxis: -14 },
    middlewares: { flip: { flipAlignment: false }, shift: false, size: {} },
    arrow: { size: 10, padding: 4 },
    place: ["top-end", 4, 100],
    room: { width: 194, height: 280 },
  },
  {
    says: "top-start, beside three lines, that may change its side, size",
    target: [
      [414, 168, 20, 20],
      [424, 208, 80, 20],
      [394, 139, 50, 20],
    ],
    size: [60, 400],
    position: "top-start",
    middlewares: { size: { padding: { right: 28 } } },
    keepsSide: false,
    place: ["bottom-start", 424, 228],
    room: { width: 472, height: 192 },
  },
  {
    says: "left-start, flip crossAxis and fallbackAxisSideDirection",
    target: [[100, 0, 100, 60]],
    size: [200, 60],
    position: "left-start",
    middlewares: { flip: { crossAxis: "alignment", fallbackAxisSideDirection: "end" } },
    place: ["right-start", 200, 25],
  },
  {
    says: "top-start, shift padding and crossAxis",
    target: [[300, 200, 20, 40]],
    size: [40, 200],
    position: "top-start",
    middlewares: { shift: { padding: { left: 27 }, crossAxis: true } },
    place: ["top-start", 300, 20],
  },
  {
    says: "top, flip padding and fallbackAxisSideDirection",
    target: [[210, 300, 40, 100]],
    size: [180, 300],
    position: "top",
    offset: { mainAxis: 10, crossAxis: 0 },
    middlewares: { flip: { padding: 10, fallbackAxisSideDirection: "start" } },
    place: ["left", 20, 115],
  },
  {
    says: "right-start",
    target: [[100, 0, 100, 80]],
    size: [40, 62],
    position: "right-start",
    middlewares: {},
    place: ["right-end", 200, 25],
  },
  {
    says: "top, from right to left, flip mainAxis and fallbackAxisSideDirection",
    target: [[100, 0, 100, 40]],
    size: [400, 20],
    position: "top",
    middlewares: { flip: { mainAxis: false, fallbackAxisSideDirection: "end" } },
    rightToLeft: true,
    place: ["left", -300, 25],
  },
  {
    says: "top, flip crossAxis and fallbackStrategy",
    target: [[400, 100, 100, 2]],
    size: [500, 340],
    position: "top",
    middlewares: { flip: { crossAxis: false, fallbackStrategy: "bestFit" } },
    place: ["bottom", 15, 102],
  },
  {
    says: "right, flip crossAxis and fallbackPlacements, no shift",
    target: [[400, 20, 10, 40]],
    size: [100, 120],
    position: "right",
    middlewares: { flip: { crossAxis: "alignment", fallbackPlacements: ["bottom"] }, shift: false },
    place: ["right", 410, -20],
  },
];

const rectOf = ([x, y, width, height]: Box): Rect => ({ x, y, width, height });

function boxAround(lines: readonly Rect[]): Rect {
  const [left, top] = [Math.min(...lines.map(({ x }) => x)), Math.min(...lines.map(({ y }) => y))];
  return {
    x: left,
    y: top,
    width: Math.max(...lines.map(({ x, width }) => x + width)) - left,
    height: Math.max(...lines.map(({ y, height }) => y + height)) - top,
  };
}

test.each(placedByReference)(
  "a panel is where the reference places it: $says",
  ({ target, size: [width, height], position, middlewares, place, room, ...given }) => {
    const lines = target.map(rectOf);
    const placed = placementOf({
      anchor: boxAround(lines),
      ...(lines.length > 1 && { lines }),
      size: { width, height },
      inner: { width, height },
      viewport: { x: 10, y: 20, width: 500, height: 400 },
      position,
      offset: given.offset ?? { mainAxis: 0, crossAxis: 0 },
      flip: flippingOf(middlewares.flip, given.keepsSide ?? true),
      shift: shiftingOf(middlewares.shift, given.asWideAsTarget ?? false),
      room: roomOf(middlewares.size),
      ...(given.arrow && { arrow: given.arrow }),
      rightToLeft: given.rightToLeft ?? false,
    });
    expect([placed.position, placed.x, placed.y]).toEqual(place);
    expect(placed.room).toEqual(room);
  },
);
