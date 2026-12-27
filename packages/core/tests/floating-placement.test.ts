import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { callEach } from "#/src/call-each.ts";
import { applyOf } from "#/src/floating-middlewares.ts";
import {
  anchoredOffsets,
  type Edges,
  type Flipping,
  type Placement,
  placementOf,
  type Shifting,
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
