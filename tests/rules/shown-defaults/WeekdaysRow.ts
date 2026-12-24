import type { LibraryExports } from "#/packages/core/spec/library.ts";

export const weekdaysRowDefaults = {
  WeekdaysRow: { cellComponent: '"th"', size: '"sm"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
