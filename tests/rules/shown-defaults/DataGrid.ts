import type { LibraryExports } from "#/scripts/library-exports.ts";

export const dataGridDefaults = {
  DataGrid: {
    sortIndicator: '"hover"',
    sortIndicatorPosition: '"trailing"',
    tableLayout: '"fixed"',
    textOverflow: '"ellipsis"',
    withRowBorders: "true",
    withScrollArea: "true",
    withTableBorder: "true",
    withTreeLines: "true",
  },
  DataGridFooter: {
    hideWithOnePage: "true",
    pagination: '"pages"',
    statusFormat: '"compact"',
    withPageSize: "true",
  },
  DataGridSelectFilter: {
    maxDisplayedValues: "2",
    multiple: "true",
    searchable: "false",
    withCounts: "true",
  },
  DataGridToggleFilter: { value: "true" },
  DataGridSelectionBar: { floatingPosition: '"grid"', withCloseButton: "true" },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };
