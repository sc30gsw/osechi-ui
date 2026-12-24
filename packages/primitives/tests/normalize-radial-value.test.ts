import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { assertProperty } from "../../../tests/support/properties.ts";
import { normalizeRadialValue } from "#/src/index.ts";

function circleDistance(left: number, right: number): number {
  const apart = Math.abs(left - right) % 360;
  return Math.min(apart, 360 - apart);
}

test("for any angle and whole step, the value is a multiple of the step from 0 up to 360, and none on the circle is nearer", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.double({ min: 0, max: 360, noNaN: true }),
      fc.integer({ min: 1, max: 120 }),
      (degree, step) => {
        const value = normalizeRadialValue(degree, step);
        const multiples = Array.from({ length: Math.ceil(360 / step) }, (_, at) => at * step);

        expect(multiples).toContain(value);
        const nearest = Math.min(...multiples.map((each) => circleDistance(each, degree)));
        expect(circleDistance(value, degree)).toBeCloseTo(nearest, 9);
      },
    ),
  );
});

test("a step of 0 counts as 1, and the smallest step keeps its six decimals", () => {
  expect(normalizeRadialValue(10.4, 0)).toBe(10);
  expect(normalizeRadialValue(10.1234567, 0.000001)).toBe(10.123457);
});

test("a value has no more decimals than its step, and an angle outside the circle is taken to its nearer end", () => {
  expect(normalizeRadialValue(0.2 + 0.1, 0.1)).toBe(0.3);
  expect(normalizeRadialValue(1.26, 0.25)).toBe(1.25);
  expect([normalizeRadialValue(-20, 10), normalizeRadialValue(400, 10)]).toEqual([0, 0]);
});
