import type * as Library from "#/packages/core/src/index.ts";

export const skeletonDefaults = {
  Skeleton: { visible: "true", animate: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
