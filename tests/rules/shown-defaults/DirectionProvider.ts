import type * as Library from "#/packages/core/src/index.ts";

export const directionProviderDefaults = {
  DirectionProvider: { detectDirection: "true", initialDirection: '"ltr"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
