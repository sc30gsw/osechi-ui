import type * as Library from "#/packages/core/src/index.ts";

export const tableOfContentsDefaults = {
  TableOfContents: { minDepthToOffset: "1", variant: '"rail"', withGuideline: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
