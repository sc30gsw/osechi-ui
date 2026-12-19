import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { assertProperty } from "../../../tests/support/properties.ts";
import { plainKey, readsItsValueAsAFunction } from "#/tests/support/values.ts";

test(
  "generated keys never name a key Solid reads as a function",
  { tags: ["rule:code-configurator-prints-renders"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(plainKey, (key) => {
        expect(key).not.toMatch(readsItsValueAsAFunction);
      }),
      { numRuns: 300_000, seed: 1 },
    );
  },
);
