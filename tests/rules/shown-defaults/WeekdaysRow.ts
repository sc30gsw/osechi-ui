import type { LibraryExports } from "#/scripts/library-exports.ts";

export const weekdaysRowDefaults = {
  WeekdaysRow: { cellComponent: '"th"', size: '"sm"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
