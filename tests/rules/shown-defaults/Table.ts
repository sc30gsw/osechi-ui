import type * as Library from "#/packages/core/src/index.ts";

export const tableDefaults = {
  Table: { captionSide: '"bottom"', withRowBorders: "true" },
  TableScrollContainer: { type: '"scrollarea"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
