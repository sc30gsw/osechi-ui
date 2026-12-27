import type { LibraryExports } from "#/scripts/library-exports.ts";

export const weekPickerInputDefaults = {
  WeekPickerInput: {
    applyOnSubmit: "true",
    closeOnChange: "true",
    dropdownType: '"popover"',
    sortDates: "true",
    type: '"default"',
    valueFormat: '"MMM D, YYYY"',
    size: '"sm"',
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
