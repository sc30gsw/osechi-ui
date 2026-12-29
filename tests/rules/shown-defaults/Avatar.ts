import type * as Library from "#/packages/core/src/index.ts";

export const avatarDefaults = {
  Avatar: { component: '"div"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
