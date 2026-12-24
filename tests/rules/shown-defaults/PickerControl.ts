import type { LibraryExports } from "#/packages/core/spec/library.ts";

export const pickerControlDefaults = {
  PickerControl: { size: '"sm"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
