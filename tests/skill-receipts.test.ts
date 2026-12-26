import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { coveredDigest } from "#/scripts/verification-skills.ts";
import { assertProperty } from "#/tests/support/properties.ts";

test(
  "coveredDigest is insensitive to order, sensitive to covered object ids, and blind outside the covered set",
  { tags: ["rule:skill-checks-data-runner"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(
        fc.uniqueArray(fc.stringMatching(/^p[0-9a-f]{1,8}$/), { minLength: 1, maxLength: 8 }),
        fc.array(fc.stringMatching(/^[0-9a-f]{40}$/), { minLength: 8, maxLength: 8 }),
        fc.nat(7),
        (paths, ids, changed) => {
          const idsAt = new Map(paths.map((path, index) => [path, ids[index] as string]));
          const lookup = (path: string) => idsAt.get(path);
          const first = coveredDigest(paths, lookup);
          expect(coveredDigest([...paths].reverse(), lookup)).toBe(first);
          const changedIds = new Map(idsAt);
          changedIds.set(paths[changed % paths.length] as string, "0".repeat(40));
          expect(coveredDigest(paths, (path) => changedIds.get(path))).not.toBe(first);
          expect(
            coveredDigest(paths, (path) => (path === "outside" ? undefined : lookup(path))),
          ).toBe(first);
        },
      ),
      { numRuns: 50 },
    );
  },
);
