import type * as Library from "#/packages/core/src/index.ts";

export const treeDefaults = {
  FlatTreeNode: { expandOnClick: "true", expandOnSpace: "true" },
  Tree: { allowRangeSelection: "true", expandOnClick: "true", expandOnSpace: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
