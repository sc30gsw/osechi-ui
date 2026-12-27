import type * as Library from "#/packages/core/src/index.ts";

export const markDefaults = {
  Mark: { color: '"yellow"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
