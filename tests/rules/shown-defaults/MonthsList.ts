import type { LibraryExports } from "#/scripts/library-exports.ts";

export const monthsListDefaults = {
  MonthsList: { monthsListFormat: '"MMM"', withCellSpacing: "true" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
