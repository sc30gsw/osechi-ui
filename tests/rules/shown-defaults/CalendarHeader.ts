import type { LibraryExports } from "#/scripts/library-exports.ts";

export const calendarHeaderDefaults = {
  CalendarHeader: {
    hasNextLevel: "true",
    nextLabel: '"Next"',
    previousLabel: '"Previous"',
    size: '"sm"',
    withNext: "true",
    withPrevious: "true",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
