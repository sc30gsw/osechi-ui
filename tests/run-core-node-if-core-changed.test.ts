import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { coreSourcesChanged } from "#/scripts/run-core-node-if-core-changed.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const source = "packages/core/src";
const reachedOnlyThroughAnotherModule = [
  "modal-stack.ts",
  "osechi-provider.tsx",
  "variables.ts",
  "color-scheme.ts",
];

test(
  "any change under packages/core/src, a deleted module or one no component imports among them, runs the core node project, and a change elsewhere runs nothing",
  { tags: ["rule:core-node-run-shared-module"] },
  async () => {
    await inTemporaryTree(
      {
        "README.md": "# Scratch\n",
        "packages/core/tests/build.test.ts": "export {};\n",
        [`${source}/index.ts`]: 'export * from "./Button.tsx";\n',
        [`${source}/Button.tsx`]:
          'import { parts } from "./parts.ts";\nexport const Button = parts;\n',
        [`${source}/parts.ts`]: "export const parts = 1;\n",
        ...Object.fromEntries(
          reachedOnlyThroughAnotherModule.map((file) => [
            `${source}/${file}`,
            "export const x = 1;\n",
          ]),
        ),
      },
      (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args);
        git("init", "--quiet", "--initial-branch=main");
        git("add", "--all");
        git("commit", "--quiet", "--message=add the core");
        git("switch", "--quiet", "--create", "topic");

        writeFileSync(join(root, "README.md"), "# Scratch, changed\n");
        writeFileSync(join(root, "packages/core/tests/build.test.ts"), "export const x = 1;\n");
        expect(coreSourcesChanged(root, "main")).toEqual([]);

        for (const file of reachedOnlyThroughAnotherModule) {
          writeFileSync(join(root, source, file), "export const x = 2;\n");
          expect(coreSourcesChanged(root, "main")).toEqual([`${source}/${file}`]);
          git("checkout", "--quiet", "--", join(source, file));
        }

        rmSync(join(root, source, "parts.ts"));
        git("commit", "--quiet", "--all", "--message=drop parts.ts");
        expect(coreSourcesChanged(root, "main")).toEqual([`${source}/parts.ts`]);
      },
    );
  },
);
