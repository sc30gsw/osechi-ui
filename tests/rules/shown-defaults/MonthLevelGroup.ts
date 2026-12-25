import type { LibraryExports } from "#/packages/core/spec/library.ts";

export const monthLevelGroupDefaults = {
  MonthLevelGroup: { numberOfColumns: "1" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
