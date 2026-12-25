import type { LibraryExports } from "#/packages/core/spec/library.ts";

export const yearLevelGroupDefaults = {
  YearLevelGroup: { numberOfColumns: "1" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
