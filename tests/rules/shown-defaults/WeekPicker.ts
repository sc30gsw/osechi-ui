import type { LibraryExports } from "#/scripts/library-exports.ts";

export const weekPickerDefaults = {
  WeekPicker: { type: '"default"', size: '"sm"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
