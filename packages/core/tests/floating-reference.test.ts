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

type Given = {
  readonly target: readonly Box[];
  readonly size: readonly [width: number, height: number];
  readonly viewport: Box;
  readonly position: FloatingPosition;
  readonly offset?: Wanted["offset"];
  readonly middlewares: FloatingMiddlewares;
  readonly arrow?: Wanted["arrow"];
  readonly asWideAsTarget?: boolean;
  readonly keepsSide?: boolean;
  readonly rightToLeft?: boolean;
};

type Expected = {
  readonly place: readonly [position: FloatingPosition, x: number, y: number];
  readonly room?: Size;
};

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

function expectPlaced(given: Given, { place, room }: Expected) {
  const lines = given.target.map(rectOf);
  const [width, height] = given.size;
  const placed = placementOf({
    anchor: boxAround(lines),
    ...(lines.length > 1 && { lines }),
    size: { width, height },
    inner: { width, height },
    viewport: rectOf(given.viewport),
    position: given.position,
    offset: given.offset ?? { mainAxis: 0, crossAxis: 0 },
    flip: flippingOf(given.middlewares.flip, given.keepsSide ?? true),
    shift: shiftingOf(given.middlewares.shift, given.asWideAsTarget ?? false),
    room: roomOf(given.middlewares.size),
    ...(given.arrow && { arrow: given.arrow }),
    rightToLeft: given.rightToLeft ?? false,
  });
  expect([placed.position, placed.x, placed.y]).toEqual(place);
  expect(placed.room).toEqual(room);
}

const tall = [180, 360] as const;

type PlacedByOption = Expected &
  Pick<Given, "position" | "middlewares"> & {
    readonly option: string;
    readonly target: readonly [x: number, y: number];
    readonly size?: Given["size"];
  };

const eachOption: readonly PlacedByOption[] = [
  {
    option: "the default",
    target: [200, 350],
    position: "bottom",
    middlewares: {},
    place: ["top", 140, 222],
  },
  {
    option: "flip mainAxis false",
    target: [200, 350],
    position: "bottom",
    middlewares: { flip: { mainAxis: false } },
    place: ["bottom", 140, 398],
  },
  {
    option: "flip crossAxis false",
    target: [420, 150],
    position: "bottom-start",
    middlewares: { flip: { crossAxis: false }, shift: false },
    place: ["bottom-start", 420, 198],
  },
  {
    option: "flip flipAlignment false",
    target: [420, 150],
    position: "bottom-start",
    middlewares: { flip: { flipAlignment: false }, shift: false },
    place: ["bottom-start", 420, 198],
  },
  {
    option: "flip crossAxis true",
    target: [60, 360],
    position: "right",
    middlewares: { flip: { crossAxis: true, fallbackPlacements: ["top"] } },
    place: ["top", 5, 232],
  },
  {
    option: "flip crossAxis alignment",
    target: [60, 360],
    position: "right",
    middlewares: { flip: { crossAxis: "alignment", fallbackPlacements: ["top"] } },
    place: ["right", 148, 275],
  },
  {
    option: "flip fallbackPlacements, in order",
    target: [250, 350],
    position: "bottom",
    middlewares: { flip: { fallbackPlacements: ["left-end", "top"] } },
    place: ["left-end", 42, 270],
  },
  {
    option: "flip fallbackPlacements, none",
    target: [200, 350],
    position: "bottom",
    middlewares: { flip: { fallbackPlacements: [] } },
    place: ["bottom", 140, 398],
  },
  {
    option: "flip fallbackStrategy initialPlacement",
    target: [200, 250],
    position: "bottom",
    middlewares: { flip: { fallbackStrategy: "initialPlacement" } },
    size: tall,
    place: ["bottom", 150, 298],
  },
  {
    option: "flip fallbackStrategy bestFit",
    target: [200, 250],
    position: "bottom",
    middlewares: { flip: { fallbackStrategy: "bestFit" } },
    size: tall,
    place: ["top", 150, -118],
  },
  {
    option: "flip fallbackAxisSideDirection start",
    target: [200, 180],
    position: "bottom",
    middlewares: { flip: { fallbackAxisSideDirection: "start" } },
    size: tall,
    place: ["left", 12, 20],
  },
  {
    option: "flip fallbackAxisSideDirection end",
    target: [200, 180],
    position: "bottom",
    middlewares: { flip: { fallbackAxisSideDirection: "end" } },
    size: tall,
    place: ["right", 288, 20],
  },
  {
    option: "flip padding on the edge it meets",
    target: [200, 220],
    position: "bottom",
    middlewares: { flip: { padding: { bottom: 20 } } },
    place: ["top", 140, 92],
  },
  {
    option: "flip padding on another edge",
    target: [200, 220],
    position: "bottom",
    middlewares: { flip: { padding: { top: 20 } } },
    place: ["bottom", 140, 268],
  },
  {
    option: "shift padding on the edge it meets",
    target: [10, 150],
    position: "bottom",
    middlewares: { shift: { padding: { left: 30 } } },
    place: ["bottom", 30, 198],
  },
  {
    option: "shift padding on another edge",
    target: [10, 150],
    position: "bottom",
    middlewares: { shift: { padding: { right: 30 } } },
    place: ["bottom", 0, 198],
  },
  {
    option: "shift mainAxis false",
    target: [10, 150],
    position: "bottom",
    middlewares: { shift: { mainAxis: false } },
    place: ["bottom", -50, 198],
  },
  {
    option: "shift crossAxis",
    target: [200, 330],
    position: "bottom",
    middlewares: { flip: false, shift: { crossAxis: true } },
    place: ["bottom", 140, 275],
  },
  {
    option: "size padding for each edge",
    target: [200, 150],
    position: "bottom",
    middlewares: { size: { padding: { bottom: 10, left: 20 } } },
    place: ["bottom", 140, 198],
    room: { width: 480, height: 192 },
  },
  {
    option: "size with shift crossAxis",
    target: [200, 150],
    position: "bottom",
    middlewares: { shift: { crossAxis: true }, size: true },
    place: ["bottom", 140, 198],
    room: { width: 500, height: 400 },
  },
];

test.each(eachOption)(
  "middlewares place a panel where the reference does, $option",
  ({ target: [x, y], position, middlewares, size = [200, 120], ...expected }) => {
    expectPlaced(
      {
        target: [[x, y, 80, 40]],
        size,
        viewport: [0, 0, 500, 400],
        position,
        middlewares,
        offset: { mainAxis: 8, crossAxis: 0 },
      },
      expected,
    );
  },
);

type Placed = Expected & Omit<Given, "viewport"> & { readonly says: string };

const fewestThatNoticeEveryChange: readonly Placed[] = [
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
  {
    says: "left-start, with an arrow",
    target: [[400, 0, 100, 20]],
    size: [200, 100],
    position: "left-start",
    middlewares: {},
    arrow: { size: 16, padding: 20 },
    place: ["left-start", 200, 20],
  },
  {
    says: "right, flip crossAxis and fallbackPlacements, no shift",
    target: [[300, 20, 20, 40]],
    size: [100, 120],
    position: "right",
    middlewares: {
      flip: { crossAxis: "alignment", fallbackPlacements: ["bottom", "right-start"] },
      shift: false,
    },
    place: ["right", 320, -20],
  },
];

test.each(fewestThatNoticeEveryChange)(
  "a panel is where the reference places it in each of the fewest cases that notice every change to the code: $says",
  ({ place, room, ...given }) => {
    expectPlaced({ ...given, viewport: [10, 20, 500, 400] }, { place, ...(room && { room }) });
  },
);
