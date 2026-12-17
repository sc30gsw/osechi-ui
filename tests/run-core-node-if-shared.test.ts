import { expect, test } from "vite-plus/test";
import {
  coreImportEdges,
  decideCoreNodeRun,
  fanInOf,
  sharedFanInThreshold,
} from "#/scripts/run-core-node-if-shared.ts";

test(
  "decideCoreNodeRun runs core node tests when a high fan-in module changes and skips otherwise",
  { tags: ["rule:run-core-node-if-shared"] },
  () => {
    const edges = new Map<string, string[]>([
      ["packages/core/src/A.tsx", ["packages/core/src/shared.ts", "packages/core/src/leaf.ts"]],
      ["packages/core/src/B.tsx", ["packages/core/src/shared.ts"]],
      ["packages/core/src/C.tsx", ["packages/core/src/shared.ts"]],
    ]);
    const fanIn = fanInOf(edges);

    expect(decideCoreNodeRun(["packages/core/src/shared.ts"], fanIn, 3)).toEqual({
      run: true,
      matched: [{ file: "packages/core/src/shared.ts", fanIn: 3 }],
    });
    expect(decideCoreNodeRun(["packages/core/src/leaf.ts"], fanIn, 3)).toEqual({
      run: false,
      matched: [],
    });
  },
);

test("the live core import graph selects parts.ts and create-theme.ts above the shared fan-in threshold", () => {
  const fanIn = fanInOf(coreImportEdges());

  expect(decideCoreNodeRun(["packages/core/src/parts.ts"], fanIn, sharedFanInThreshold).run).toBe(
    true,
  );
  expect(
    decideCoreNodeRun(["packages/core/src/create-theme.ts"], fanIn, sharedFanInThreshold).run,
  ).toBe(true);
});
