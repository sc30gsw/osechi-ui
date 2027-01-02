import type * as Library from "#/packages/core/src/index.ts";

export const actionBarDefaults = {
  ActionBar: { closeOnEscape: "false", keepMounted: "false", withinPortal: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
