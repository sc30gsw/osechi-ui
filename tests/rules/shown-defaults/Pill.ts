import type * as Library from "#/packages/core/src/index.ts";

export const pillDefaults = {
  Pill: { variant: '"default"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
