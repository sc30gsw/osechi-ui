import type { LibraryExports } from "#/scripts/library-exports.ts";

export const dateInputDefaults = {
  DateInput: {
    clearSectionMode: '"both"',
    fixOnBlur: "true",
    valueFormat: '"MMMM D, YYYY"',
    size: '"sm"',
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
