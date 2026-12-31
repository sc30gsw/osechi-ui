import type { LibraryExports } from "#/scripts/library-exports.ts";

export const miniCalendarDefaults = {
  MiniCalendar: { monthLabelFormat: '"MMM"', numberOfDays: "7", size: '"sm"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
