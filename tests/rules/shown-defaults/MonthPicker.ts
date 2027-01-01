import type { LibraryExports } from "#/scripts/library-exports.ts";

export const monthPickerDefaults = {
  MonthPicker: { type: '"default"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
