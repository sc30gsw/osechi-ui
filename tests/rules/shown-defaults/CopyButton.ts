import type * as Library from "#/packages/core/src/index.ts";

export const copyButtonDefaults = {
  CopyButton: { timeout: "1000" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
