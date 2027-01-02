import type { DataGridLabels } from "#/src/types.ts";

export type WrittenLabel = Exclude<keyof DataGridLabels, "rowMoved">;

type Count = "column" | "count" | "filtered" | "from" | "page" | "to" | "total";

type Counts = { readonly [Name in Count]?: number | string };

const english = {
  selectAll: "Select all rows",
  selectRow: "Select row",
  rowNumber: "#",
  dragToReorder: "Drag to reorder",
  expandRow: "Expand row",
  collapseRow: "Collapse row",
  globalFilterPlaceholder: "Search...",
  selectionBarSelected: "{count} selected",
  selectionBarClear: "Clear selection",
  clearFilters: "Clear filters",
  clearFilter: "Clear filter",
  clearColumnFilter: "Clear {column} filter",
  filterValuePlaceholder: "Value",
  filterOperator: "Operator",
  filterSearchPlaceholder: "Search",
  filterNothingFound: "Nothing found",
  filterSelectedCount: "{count} selected",
  pageSize: "{count} / page",
  pageSizeLabel: "Rows per page",
  footerRange: "{from}–{to} of {total}",
  footerRangeLong: "Showing {from}–{to} of {total}",
  footerRows: "{count} rows",
  footerRowsOne: "{count} row",
  footerSelected: "{count} selected",
  footerPage: "Page {page} of {total}",
  footerPageUnknownTotal: "Page {page}",
  paginationPrevious: "Previous page",
  paginationNext: "Next page",
  rowCount: "{count} rows",
  rowCountOne: "{count} row",
  rowCountFiltered: "{filtered} of {count} rows",
} as const satisfies Pick<DataGridLabels, WrittenLabel>;

export function labelOf(given: Partial<DataGridLabels> | undefined, name: WrittenLabel): string {
  return given?.[name] ?? english[name];
}

export function withCounts(label: string, counts: Counts): string {
  return label.replace(/\{(\w+)\}/g, (written, name: Count) => String(counts[name] ?? written));
}
