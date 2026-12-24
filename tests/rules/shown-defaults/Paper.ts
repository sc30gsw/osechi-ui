import type * as Library from "#/packages/core/src/index.ts";

export const paperDefaults = {
  Paper: { component: '"div"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
