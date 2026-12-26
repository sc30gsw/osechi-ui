import type * as Library from "#/packages/core/src/index.ts";

export const affixDefaults = {
  Affix: { withinPortal: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
