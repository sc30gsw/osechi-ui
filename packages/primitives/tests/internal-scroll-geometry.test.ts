import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { assertProperty } from "../../../tests/support/properties.ts";
import {
  distanceTo,
  easeInOutQuad,
  isADrag,
  isAtTheEnd,
  nearestTo,
  type Placement,
  scrollableSides,
} from "#/src/internal-scroll-geometry.ts";

const pixels = fc.integer({ min: -2_000, max: 2_000 });
const sizes = fc.integer({ min: 0, max: 1_000 });
const placements: fc.Arbitrary<Placement> = fc.record({
  axis: fc.constantFrom("x", "y"),
  alignment: fc.constantFrom("start", "end", "center"),
  offset: fc.integer({ min: 0, max: 200 }),
  isList: fc.boolean(),
  fromStart: pixels.filter((from) => from !== 0),
  targetSize: sizes,
  viewSize: sizes,
});

test("for generated placements that are no list, the target lands offset pixels from the edge it is aligned with, or in the middle of the view", async (context) => {
  await assertProperty(
    context,
    fc.property(placements, (placement) => {
      const { alignment, offset, fromStart, targetSize, viewSize } = placement;
      const start = fromStart - distanceTo({ ...placement, isList: false });
      const lands = {
        start: offset,
        end: viewSize - offset - targetSize,
        center: (viewSize - targetSize) / 2,
      };
      expect(start).toBeCloseTo(lands[alignment], 6);
    }),
  );
});

test("for generated placements in a list, it scrolls as without one or not at all, and always when the target is past the edge", async (context) => {
  await assertProperty(
    context,
    fc.property(placements, (placement) => {
      const { alignment, offset, fromStart, targetSize, viewSize } = placement;
      const plain = distanceTo({ ...placement, isList: false });
      const listed = distanceTo({ ...placement, isList: true });
      const past = {
        start: fromStart < offset,
        end: fromStart + targetSize > viewSize - offset,
        center: true,
      };
      expect([plain, 0]).toContain(listed);
      if (past[alignment]) expect(listed).toBe(plain);
    }),
  );
});

test("a target at the start of the view stays, whatever the alignment", async (context) => {
  await assertProperty(
    context,
    fc.property(placements, (placement) => {
      expect(distanceTo({ ...placement, fromStart: 0 })).toBe(0);
    }),
  );
});

test("the default easing starts at 0, ends at 1, is half way at half the time and never goes back", async (context) => {
  expect([0, 0.5, 1].map(easeInOutQuad)).toEqual([0, 0.5, 1]);
  const progress = fc.double({ min: 0, max: 1, noNaN: true });
  await assertProperty(
    context,
    fc.property(progress, progress, (one, other) => {
      expect(easeInOutQuad(Math.max(one, other))).toBeGreaterThanOrEqual(
        easeInOutQuad(Math.min(one, other)) - Number.EPSILON,
      );
    }),
  );
});

test("for generated positions in generated room, a side can scroll exactly when more than one pixel waits there", async (context) => {
  await assertProperty(
    context,
    fc.property(sizes, sizes, (room, position) => {
      const fromStart = Math.min(position, room);
      expect(scrollableSides(fromStart, room)).toEqual({
        canScrollStart: fromStart > 1,
        canScrollEnd: room - fromStart > 1,
      });
    }),
  );
});

test("a move of more than five pixels either way is a drag", () => {
  expect([-6, -5, 0, 5, 6].map(isADrag)).toEqual([true, false, false, false, true]);
});

test("the nearest is the last of those as near, and none is -1", async (context) => {
  expect(nearestTo(0, [])).toBe(-1);
  await assertProperty(
    context,
    fc.property(pixels, fc.array(pixels, { minLength: 1 }), (offset, tops) => {
      const distances = tops.map((top) => Math.abs(top - offset));
      expect(nearestTo(offset, tops)).toBe(distances.lastIndexOf(Math.min(...distances)));
    }),
  );
});

test("a page is at its end once it was scrolled as far as it goes, and never with no room to scroll", () => {
  expect([isAtTheEnd(100, 100), isAtTheEnd(99, 100), isAtTheEnd(98, 100)]).toEqual([
    true,
    true,
    false,
  ]);
  expect([isAtTheEnd(0, 0.5), isAtTheEnd(5, 0)]).toEqual([false, false]);
});

test("a list scrolls back to a target that ends as far before the edge of the view as it is wide", () => {
  const placement = { axis: "x", alignment: "end", offset: 0, isList: true } as const;

  expect(distanceTo({ ...placement, fromStart: 10, targetSize: 20, viewSize: 50 })).toBe(-20);
});
