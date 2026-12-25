import type { LibraryExports } from "#/scripts/library-exports.ts";

export const pickerControlDefaults = {
  PickerControl: { size: '"sm"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
