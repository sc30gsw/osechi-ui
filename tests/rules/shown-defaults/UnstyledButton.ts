import type * as Library from "#/packages/core/src/index.ts";

export const unstyledButtonDefaults = {
  UnstyledButton: { component: '"button"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
