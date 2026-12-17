import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { sharedModulesTouched } from "#/scripts/run-core-node-if-shared.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const source = "packages/core/src";

test(
  "a change to a core module that a component imports, at the head or at the merge base, runs the core node project, and a change to a module only the barrel or no component imports runs nothing",
  { tags: ["rule:core-node-run-shared-module"] },
  async () => {
    await inTemporaryTree(
      {
        "packages/core/package.json": "{}\n",
        [`${source}/index.ts`]:
          'export * from "./Button.tsx";\nexport * from "./Card.tsx";\nexport * from "./barrel-only.ts";\n',
        [`${source}/Button.tsx`]:
          'import { parts } from "#/src/parts.ts";\nimport { old } from "./old.ts";\nexport const Button = [parts, old];\n',
        [`${source}/Card.tsx`]: "export const Card = 1;\n",
        [`${source}/parts.ts`]: "export const parts = 1;\n",
        [`${source}/old.ts`]: "export const old = 1;\n",
        [`${source}/barrel-only.ts`]: "export const barrelOnly = 1;\n",
      },
      (root) => {
        const git = (...args: string[]) => gitInScratchRepository(root, args);
        const edit = (file: string, text: string) => writeFileSync(join(root, source, file), text);
        git("init", "--quiet", "--initial-branch=main");
        git("add", "--all");
        git("commit", "--quiet", "--message=add the core");
        git("switch", "--quiet", "--create", "topic");

        edit("barrel-only.ts", "export const barrelOnly = 2;\n");
        edit("Card.tsx", "export const Card = 2;\n");
        expect(sharedModulesTouched(root, "main")).toEqual([]);

        edit("parts.ts", "export const parts = 2;\n");
        expect(sharedModulesTouched(root, "main")).toEqual([`${source}/parts.ts`]);

        git("checkout", "--quiet", "--", ".");
        rmSync(join(root, source, "old.ts"));
        edit(
          "Button.tsx",
          'import { parts } from "#/src/parts.ts";\nexport const Button = [parts];\n',
        );
        git("commit", "--quiet", "--all", "--message=drop old.ts");
        expect(sharedModulesTouched(root, "main")).toEqual([`${source}/old.ts`]);
      },
    );
  },
);
