import type * as Library from "#/packages/core/src/index.ts";

export const emptyStateDefaults = {
  EmptyState: { align: '"center"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
