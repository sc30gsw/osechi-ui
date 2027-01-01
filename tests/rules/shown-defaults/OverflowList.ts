import type * as Library from "#/packages/core/src/index.ts";

export const overflowListDefaults = {
  OverflowList: { collapseFrom: '"end"', maxRows: "1" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
