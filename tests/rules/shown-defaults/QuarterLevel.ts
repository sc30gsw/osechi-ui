import type { LibraryExports } from "#/scripts/library-exports.ts";

export const quarterLevelDefaults = {
  QuarterLevel: { yearLabelFormat: '"YYYY"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
