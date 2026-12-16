import fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { assertProperty } from "../../../tests/support/properties.ts";
import { plainKey } from "#/tests/support/values.ts";

test(
  "generated keys never name the key Solid calls as a function",
  { tags: ["rule:code-configurator-prints-renders"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(plainKey, (key) => {
        expect(key).not.toBe("ref");
      }),
      { numRuns: 100_000, seed: 1 },
    );
  },
);
