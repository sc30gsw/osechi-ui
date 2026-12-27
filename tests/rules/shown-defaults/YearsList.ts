import type { LibraryExports } from "#/scripts/library-exports.ts";

export const yearsListDefaults = {
  YearsList: { yearsListFormat: '"YYYY"', withCellSpacing: "true" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
