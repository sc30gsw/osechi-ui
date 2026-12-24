import type { LibraryExports } from "#/packages/core/spec/library.ts";

export const monthLevelDefaults = {
  MonthLevel: { monthLabelFormat: '"MMMM YYYY"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
