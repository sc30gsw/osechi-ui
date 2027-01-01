import type { LibraryExports } from "#/scripts/library-exports.ts";

export const yearPickerDefaults = {
  YearPicker: { type: '"default"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
