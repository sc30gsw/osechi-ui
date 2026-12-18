import type * as Library from "#/packages/core/src/index.ts";

export const gridDefaults = {
  Grid: { columns: "12", grow: "false" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
