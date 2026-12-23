import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { assertProperty } from "../../../tests/support/properties.ts";
import { clampMovePosition } from "#/src/index.ts";

const share = fc.double({ min: -3, max: 3, noNaN: true });

test("for any position, each number is between 0 and 1, and one that is already there stays", async (context) => {
  await assertProperty(
    context,
    fc.property(fc.record({ x: share, y: share }), (position) => {
      const clamped = clampMovePosition(position);
      for (const axis of ["x", "y"] as const) {
        const given = position[axis];
        expect(clamped[axis]).toBe(given <= 0 ? 0 : given > 1 ? 1 : given);
      }
    }),
    { examples: [[{ x: -0, y: 0 }]] },
  );
});
