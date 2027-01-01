import type { LibraryExports } from "#/scripts/library-exports.ts";

export const yearPickerInputDefaults = {
  YearPickerInput: {
    applyOnSubmit: "true",
    closeOnChange: "true",
    dropdownType: '"popover"',
    sortDates: "true",
    type: '"default"',
    valueFormat: '"YYYY"',
    size: '"sm"',
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
