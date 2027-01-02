import type * as Library from "#/packages/core/src/index.ts";

export const spoilerDefaults = {
  Spoiler: { maxHeight: "100", defaultExpanded: "false" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
