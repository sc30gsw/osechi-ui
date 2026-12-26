import type { LibraryExports } from "#/scripts/library-exports.ts";

export const quartersListDefaults = {
  QuartersList: { quartersListFormat: '"[Q]Q"', withCellSpacing: "true" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
