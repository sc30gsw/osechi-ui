import type { LibraryExports } from "#/scripts/library-exports.ts";

export const quarterPickerInputDefaults = {
  QuarterPickerInput: {
    applyOnSubmit: "true",
    closeOnChange: "true",
    dropdownType: '"popover"',
    sortDates: "true",
    type: '"default"',
    valueFormat: '"[Q]Q YYYY"',
    size: '"sm"',
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
