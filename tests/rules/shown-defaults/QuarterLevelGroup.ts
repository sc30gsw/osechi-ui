import type { LibraryExports } from "#/packages/core/spec/library.ts";

export const quarterLevelGroupDefaults = {
  QuarterLevelGroup: { numberOfColumns: "1" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
