import type { LibraryExports } from "#/scripts/library-exports.ts";

export const monthPickerInputDefaults = {
  MonthPickerInput: {
    applyOnSubmit: "true",
    closeOnChange: "true",
    dropdownType: '"popover"',
    sortDates: "true",
    type: '"default"',
    valueFormat: '"MMMM YYYY"',
    size: '"sm"',
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
