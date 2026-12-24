import type * as Library from "#/packages/core/src/index.ts";

export const closeButtonDefaults = {
  CloseButton: { component: '"button"', size: '"md"', variant: '"subtle"' },
  CloseIcon: { size: '"var(--cb-icon-size, 70%)"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
