import type * as Library from "#/packages/core/src/index.ts";

export const closeButtonDefaults = {
  CloseButton: { component: '"button"', size: '"md"', variant: '"subtle"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
