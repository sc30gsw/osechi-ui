import { describe, expect, test } from "vite-plus/test";
import { primitiveSpecs } from "#/spec/registry.ts";
import { primitivesLibrary } from "#/tests/built-library.ts";
import { browserResourcesReadDuring, renderedOnTheServer } from "#/tests/support/server-harness.ts";

for (const [section, spec] of primitiveSpecs) {
  describe(`primitive specs (server) > ${section}`, () => {
    for (const entry of spec.entries) {
      if (entry.env !== "server") continue;
      test(entry.id, async () => {
        const run = async () => {
          await entry.check({
            library: primitivesLibrary,
            render: renderedOnTheServer,
            browserResourcesReadDuring,
          });
        };
        if (entry.status === "holds") {
          await run();
        } else {
          expect(entry.status.fails.trim()).not.toBe("");
          await expect(run()).rejects.toThrow(entry.status.fails);
        }
      });
    }
  });
}
