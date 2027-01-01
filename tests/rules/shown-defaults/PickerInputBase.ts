import type { LibraryExports } from "#/scripts/library-exports.ts";

export const pickerInputBaseDefaults = {
  PickerInputBase: {
    clearSectionMode: '"both"',
    type: '"default"',
    size: '"sm"',
    dropdownType: '"popover"',
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
