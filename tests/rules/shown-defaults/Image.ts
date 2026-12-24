import type * as Library from "#/packages/core/src/index.ts";

export const imageDefaults = {
  Image: { component: '"img"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
