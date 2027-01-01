import type { DataGridLabels } from "#/src/types.ts";

export type WrittenLabel = Exclude<keyof DataGridLabels, "rowMoved">;

type Counts = { readonly count: number | string; readonly filtered?: number };

const english = {
  selectAll: "Select all rows",
  selectRow: "Select row",
  rowNumber: "#",
  dragToReorder: "Drag to reorder",
  globalFilterPlaceholder: "Search...",
  selectionBarSelected: "{count} selected",
  selectionBarClear: "Clear selection",
  rowCount: "{count} rows",
  rowCountOne: "{count} row",
  rowCountFiltered: "{filtered} of {count} rows",
} as const satisfies Pick<DataGridLabels, WrittenLabel>;

export function labelOf(given: Partial<DataGridLabels> | undefined, name: WrittenLabel): string {
  return given?.[name] ?? english[name];
}

export function withCounts(label: string, counts: Counts): string {
  return label.replace(/\{(count|filtered)\}/g, (written, name: keyof Counts) =>
    String(counts[name] ?? written),
  );
}
