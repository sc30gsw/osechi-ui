import type * as Library from "#/packages/core/src/index.ts";

export const dialogDefaults = {
  Dialog: { shadow: '"md"', withBorder: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
