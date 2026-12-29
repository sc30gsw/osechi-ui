import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { stepAt } from "#/src/timeline-steps.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const places = (count: number) => Array.from({ length: count }, (_, index) => index);

const timelines = fc.record({
  active: fc.integer({ min: -2, max: 8 }),
  count: fc.integer({ min: 1, max: 6 }),
});

test("the items up to active are reached, with the lines between them", async (context) => {
  await assertProperty(
    context,
    fc.property(timelines, ({ active, count }) => {
      const steps = places(count).map((index) =>
        stepAt(index, { active, count, reverseActive: false }),
      );
      expect(steps.map((step) => step.active)).toEqual(
        places(count).map((index) => index <= active),
      );
      expect(steps.map((step) => step.lineActive)).toEqual(
        places(count).map((index) => index < active),
      );
    }),
  );
});

test("reverseActive reaches the items that as many places from the end would", async (context) => {
  await assertProperty(
    context,
    fc.property(timelines, ({ active, count }) => {
      const reached = (reverseActive: boolean) =>
        places(count).map((index) => stepAt(index, { active, count, reverseActive }).active);
      expect(reached(true)).toEqual(reached(false).toReversed());
    }),
  );
});

test("at most one item is the current one, and it is reached", async (context) => {
  await assertProperty(
    context,
    fc.property(timelines, fc.boolean(), ({ active, count }, reverseActive) => {
      const current = places(count)
        .map((index) => stepAt(index, { active, count, reverseActive }))
        .filter((step) => step.current);
      expect(current).toHaveLength(active >= 0 && active < count ? 1 : 0);
      expect(current.every((step) => step.active)).toBe(true);
    }),
  );
});

test("without a count no item is last, and reverseActive reaches none", () => {
  const steps = { active: 1, count: undefined, reverseActive: true };
  expect(places(3).map((index) => stepAt(index, steps).active)).toEqual([false, false, false]);
  expect(places(3).map((index) => stepAt(index, steps).last)).toEqual([false, false, false]);
});
