import type * as Library from "#/packages/core/src/index.ts";

export const breadcrumbsDefaults = {
  Breadcrumbs: { collapseFrom: '"start"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
