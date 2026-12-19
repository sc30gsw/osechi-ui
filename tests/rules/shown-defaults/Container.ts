import type * as Library from "#/packages/core/src/index.ts";

export const containerDefaults = {
  Container: { size: '"md"', strategy: '"block"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
