import type { LibraryExports } from "#/scripts/library-exports.ts";

export const calendarDefaults = {
  Calendar: {
    decadeLabelFormat: '"YYYY"',
    enableKeyboardNavigation: "true",
    maxLevel: '"decade"',
    minLevel: '"month"',
    monthLabelFormat: '"MMMM YYYY"',
    monthsListFormat: '"MMM"',
    numberOfColumns: "1",
    withCellSpacing: "true",
    yearLabelFormat: '"YYYY"',
    yearsListFormat: '"YYYY"',
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
