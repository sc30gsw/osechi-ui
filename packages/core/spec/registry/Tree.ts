import { treeLook } from "#/spec/look/Tree.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { treeSpec } from "#/spec/Tree.ts";

export const treeRows = {
  FlatTreeNode: { coveredBy: "Tree" },
  Tree: { function: { written: treeSpec }, look: { written: treeLook } },
} as const satisfies RegistryRows;

type Own = typeof treeRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
