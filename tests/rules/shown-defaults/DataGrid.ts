import type { LibraryExports } from "#/scripts/library-exports.ts";

export const dataGridDefaults = {
  DataGrid: {
    tableLayout: '"fixed"',
    textOverflow: '"ellipsis"',
    withRowBorders: "true",
    withScrollArea: "true",
    withTableBorder: "true",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
