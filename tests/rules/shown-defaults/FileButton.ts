import type * as Library from "#/packages/core/src/index.ts";

export const fileButtonDefaults = {
  FileButton: { disabled: "false", multiple: "false" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
