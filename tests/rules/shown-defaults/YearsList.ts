import type { LibraryExports } from "#/packages/core/spec/library.ts";

export const yearsListDefaults = {
  YearsList: { yearsListFormat: '"YYYY"', withCellSpacing: "true" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
