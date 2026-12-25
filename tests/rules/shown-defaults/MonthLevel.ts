import type { LibraryExports } from "#/scripts/library-exports.ts";

export const monthLevelDefaults = {
  MonthLevel: { monthLabelFormat: '"MMMM YYYY"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
