import type { LibraryExports } from "#/scripts/library-exports.ts";

export const datePickerDefaults = {
  DatePicker: { type: '"default"', size: '"sm"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
