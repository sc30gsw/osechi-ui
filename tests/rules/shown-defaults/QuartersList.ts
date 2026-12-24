import type { LibraryExports } from "#/packages/core/spec/library.ts";

export const quartersListDefaults = {
  QuartersList: { quartersListFormat: '"[Q]Q"', withCellSpacing: "true" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
