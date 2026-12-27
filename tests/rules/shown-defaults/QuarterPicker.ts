import type { LibraryExports } from "#/scripts/library-exports.ts";

export const quarterPickerDefaults = {
  QuarterPicker: { quartersListFormat: '"[Q]Q"', type: '"default"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
