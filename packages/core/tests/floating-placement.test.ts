import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { callEach } from "#/src/call-each.ts";
import {
  applyOf,
  type FloatingMiddlewares,
  flippingOf,
  roomOf,
  shiftingOf,
} from "#/src/floating-middlewares.ts";
import {
  anchoredOffsets,
  type Edges,
  type Flipping,
  type Placement,
  placementOf,
  type Shifting,
  type Size,
  type Wanted,
} from "#/src/floating-placement.ts";
import {
  alignOf,
  type FloatingAlign,
  type FloatingPosition,
  type FloatingSide,
  isVertical,
  positionIn,
  sideOf,
} from "#/src/floating-position.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const sides = ["top", "right", "bottom", "left"] as const satisfies readonly FloatingSide[];
const aligns = ["start", "end"] as const satisfies readonly FloatingAlign[];
const positions: readonly FloatingPosition[] = sides.flatMap((side) => [
  side,
  ...aligns.map((align) => `${side}-${align}` as const),
]);

const viewport = { x: 0, y: 0, width: 1000, height: 800 };

const every5 = { top: 5, right: 5, bottom: 5, left: 5 } as const satisfies Edges;

const flipping = {
  padding: every5,
  mainAxis: true,
  crossAxis: true,
  fallbacks: undefined,
  acrossFrom: "none",
  flipsAlignment: true,
  otherwise: "bestFit",
} as const satisfies Flipping;

const shifting = { padding: every5, along: () => true, over: false } as const satisfies Shifting;

const drawn = fc.record({
  anchor: fc.record({
    x: fc.integer({ min: 0, max: 900 }),
    y: fc.integer({ min: 0, max: 700 }),
    width: fc.integer({ min: 1, max: 100 }),
    height: fc.integer({ min: 1, max: 100 }),
  }),
  size: fc.record({
    width: fc.integer({ min: 20, max: 400 }),
    height: fc.integer({ min: 20, max: 300 }),
  }),
  position: fc.constantFrom(...positions),
  mainAxis: fc.integer({ min: 0, max: 20 }),
  crossAxis: fc.integer({ min: -20, max: 20 }),
  rightToLeft: fc.boolean(),
});

const wantedFrom = (given: typeof drawn extends fc.Arbitrary<infer Drawn> ? Drawn : never) =>
  ({
    anchor: given.anchor,
    size: given.size,
    inner: given.size,
    viewport,
    position: given.position,
    offset: { mainAxis: given.mainAxis, crossAxis: given.crossAxis },
    rightToLeft: given.rightToLeft,
  }) satisfies Wanted;

function pointAt({ anchor, size, rightToLeft }: Wanted, placement: Placement) {
  const { side, align, sideOffset, alignOffset } = anchoredOffsets(
    { anchor, size, rightToLeft },
    placement,
  );
  const across = isVertical(side) ? "x" : "y";
  const length = across === "x" ? "width" : "height";
  const near = anchor[across];
  const far = anchor[across] + anchor[length] - size[length];
  const fromNear = (align === "start") !== (rightToLeft && isVertical(side));
  const along =
    align === "center"
      ? (near + far) / 2 + alignOffset
      : fromNear
        ? near + alignOffset
        : far - alignOffset;
  const away = {
    top: anchor.y - size.height - sideOffset,
    bottom: anchor.y + anchor.height + sideOffset,
    left: anchor.x - size.width - sideOffset,
    right: anchor.x + anchor.width + sideOffset,
  }[side];
  return across === "x" ? { x: along, y: away } : { x: away, y: along };
}

test("with no correction a panel is at the position asked for, its offset away", async (context) => {
  await assertProperty(
    context,
    fc.property(drawn, (given) => {
      const wanted = wantedFrom(given);
      const placed = placementOf(wanted);
      expect(placed.position).toBe(given.position);
      expect(placed.room).toBeUndefined();
      const { align, sideOffset } = anchoredOffsets(wanted, placed);
      expect(align).toBe(alignOf(given.position) ?? "center");
      expect(sideOffset).toBeCloseTo(given.mainAxis);
    }),
  );
});

test("the offsets from the anchor put the panel at the point that was chosen", async (context) => {
  await assertProperty(
    context,
    fc.property(drawn, (given) => {
      const wanted = {
        ...wantedFrom(given),
        flip: flipping,
        shift: shifting,
      } satisfies Wanted;
      const placed = placementOf(wanted);
      const point = pointAt(wanted, placed);
      expect(point.x).toBeCloseTo(placed.x);
      expect(point.y).toBeCloseTo(placed.y);
    }),
  );
});

test("flip keeps a position with room, and otherwise moves to the opposite side or alignment only", async (context) => {
  await assertProperty(
    context,
    fc.property(drawn, (given) => {
      const wanted = {
        ...wantedFrom(given),
        flip: flipping,
      } satisfies Wanted;
      const { position } = placementOf(wanted);
      const straight = placementOf(wantedFrom(given));
      const fits =
        straight.x >= 5 &&
        straight.y >= 5 &&
        straight.x + given.size.width <= viewport.width - 5 &&
        straight.y + given.size.height <= viewport.height - 5;
      if (fits) expect(position).toBe(given.position);
      expect(isVertical(sideOf(position))).toBe(isVertical(sideOf(given.position)));
      expect(alignOf(position) === undefined).toBe(alignOf(given.position) === undefined);
    }),
  );
});

test("shift never lets a panel leave its anchor, and keeps it in view while the anchor is", async (context) => {
  await assertProperty(
    context,
    fc.property(drawn, (given) => {
      const wanted = {
        ...wantedFrom(given),
        shift: shifting,
      } satisfies Wanted;
      const placed = placementOf(wanted);
      const across = isVertical(sideOf(placed.position)) ? "x" : "y";
      const length = across === "x" ? "width" : "height";
      const least = given.anchor[across] - given.size[length];
      const most = given.anchor[across] + given.anchor[length];
      expect(placed[across]).toBeGreaterThanOrEqual(least);
      expect(placed[across]).toBeLessThanOrEqual(most);
      if (most >= 5 && least <= viewport[length] - given.size[length] - 5) {
        expect(placed[across]).toBeGreaterThanOrEqual(5);
        expect(placed[across] + given.size[length]).toBeLessThanOrEqual(viewport[length] - 5);
      }
    }),
  );
});

const tall = { width: 180, height: 360 };

type Placed = {
  readonly option: string;
  readonly target: readonly [x: number, y: number];
  readonly position: FloatingPosition;
  readonly middlewares: FloatingMiddlewares;
  readonly size?: Size;
  readonly place: readonly [position: FloatingPosition, x: number, y: number];
  readonly room?: Size;
};

const placedByReference: readonly Placed[] = [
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

test.each(placedByReference)(
  "middlewares place a panel where the reference does, $option",
  ({ target: [x, y], position, middlewares, size = { width: 200, height: 120 }, ...expected }) => {
    const placed = placementOf({
      anchor: { x, y, width: 80, height: 40 },
      size,
      inner: size,
      viewport: { x: 0, y: 0, width: 500, height: 400 },
      position,
      offset: { mainAxis: 8, crossAxis: 0 },
      flip: flippingOf(middlewares.flip, true),
      shift: shiftingOf(middlewares.shift, false),
      room: roomOf(middlewares.size),
      rightToLeft: false,
    });
    expect([placed.position, placed.x, placed.y]).toEqual(expected.place);
    expect(placed.room).toEqual(expected.room);
  },
);

test("left and right change places from right to left, and keep their alignment", () => {
  expect(positionIn("rtl", "left")).toBe("right");
  expect(positionIn("rtl", "right-end")).toBe("left-end");
  expect(positionIn("rtl", "top-start")).toBe("top-start");
  expect(positionIn("ltr", "left-start")).toBe("left-start");
});

test("only the size given as settings has an apply", () => {
  const apply = () => {};
  expect(applyOf({ apply })).toBe(apply);
  expect(applyOf({})).toBeUndefined();
  expect(applyOf(true)).toBeUndefined();
  expect(applyOf(undefined)).toBeUndefined();
});

test("callEach runs every call and then throws the first error", () => {
  const said: string[] = [];
  const failing = (what: string) => () => {
    said.push(what);
    throw new Error(what);
  };
  expect(() =>
    callEach([failing("one"), undefined, failing("two"), () => void said.push("three")]),
  ).toThrow("one");
  expect(said).toEqual(["one", "two", "three"]);
});
