import type * as Library from "#/packages/core/src/index.ts";

export const badgeDefaults = {
  Badge: { component: '"div"', variant: '"filled"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
