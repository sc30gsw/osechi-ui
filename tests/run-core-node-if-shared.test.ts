import { expect, test } from "vite-plus/test";
import {
  coreImportsIn,
  sharedModules,
  sharedModulesTouched,
} from "#/scripts/run-core-node-if-shared.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

test(
  "a change to a core module that the threshold's number of core modules import runs the core node project, and a change to any other runs nothing",
  { tags: ["rule:core-node-run-shared-module"] },
  () => {
    const imports = new Map([
      ["src/A.tsx", ["src/parts.ts", "src/parts.ts", "src/a.ts"]],
      ["src/B.tsx", ["src/parts.ts"]],
      ["src/parts.ts", ["src/tokens.ts"]],
      ["src/a.ts", []],
      ["src/tokens.ts", []],
    ]);

    expect(sharedModules(imports, 2)).toEqual(["src/parts.ts"]);
    expect(sharedModulesTouched(["src/parts.ts", "README.md"], ["src/parts.ts"])).toEqual([
      "src/parts.ts",
    ]);
    expect(sharedModulesTouched(["src/A.tsx", "src/a.ts"], ["src/parts.ts"])).toEqual([]);

    const shared = sharedModules(coreImportsIn(repositoryRoot));
    expect(shared).toContain("packages/core/src/parts.ts");
    expect(shared).toContain("packages/core/src/create-theme.ts");
    expect(shared).not.toContain("packages/core/src/Button.tsx");
  },
);
