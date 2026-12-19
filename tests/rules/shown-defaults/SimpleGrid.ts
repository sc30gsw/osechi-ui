import type * as Library from "#/packages/core/src/index.ts";

export const simpleGridDefaults = {
  SimpleGrid: { autoFlow: '"auto-fill"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
