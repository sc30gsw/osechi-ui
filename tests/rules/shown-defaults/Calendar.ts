import type { LibraryExports } from "#/scripts/library-exports.ts";

export const calendarDefaults = {
  Calendar: { enableKeyboardNavigation: "true", maxLevel: '"decade"', minLevel: '"month"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
