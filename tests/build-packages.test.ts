import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { removePackageOutputs } from "#/tests/support/build-packages.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

test(
  "the package build starts from no output, so a restored cached build never keeps a file that an earlier build left in dist",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree({ "packages/core/src/a.ts": "export {};\n" }, (directory) => {
      for (const name of ["core", "form"]) {
        mkdirSync(join(directory, "packages", name, "dist"), { recursive: true });
        writeFileSync(join(directory, "packages", name, "dist", "Foo.jsx"), "x\n");
      }
      removePackageOutputs(directory);
      expect(existsSync(join(directory, "packages", "core", "dist"))).toBe(false);
      expect(existsSync(join(directory, "packages", "form", "dist"))).toBe(false);
      expect(existsSync(join(directory, "packages", "core", "src", "a.ts"))).toBe(true);
    });
  },
);
