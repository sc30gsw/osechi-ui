import { createSortedRowModel, type RowData, type Table } from "#/src/internal-table-core.ts";
import { utilityOf } from "#/src/internal-utility-columns.ts";
import type {
  DataGridColumn,
  DataGridFeatures,
  DataGridRow,
  DataGridTable,
  ExportColumnScope,
  ExportOptions,
  ExportRowScope,
} from "#/src/types.ts";

export type Exported = { readonly headers: readonly string[]; readonly rows: readonly unknown[][] };

function columnsOf<Data extends RowData>(
  table: DataGridTable<Data>,
  scope: ExportColumnScope,
): DataGridColumn<Data>[] {
  if (scope === "visible") {
    return [
      ...table.getStartVisibleLeafColumns(),
      ...table.getCenterVisibleLeafColumns(),
      ...table.getEndVisibleLeafColumns(),
    ];
  }
  if (scope === "all") {
    return [
      ...table.getStartLeafColumns(),
      ...table.getCenterLeafColumns(),
      ...table.getEndLeafColumns(),
    ];
  }
  return scope.flatMap((id) => table.getColumn(id) ?? []);
}

function sortedUnfiltered<Data extends RowData>(table: DataGridTable<Data>): DataGridRow<Data>[] {
  if (table.options.manualSorting) return table.getCoreRowModel().flatRows;
  const unfiltered: Table<DataGridFeatures, Data> = Object.create(table, {
    getPreSortedRowModel: { value: table.getCoreRowModel },
  });
  return createSortedRowModel<DataGridFeatures, Data>()(unfiltered)().flatRows;
}

function rowsOf<Data extends RowData>(
  table: DataGridTable<Data>,
  scope: ExportRowScope,
): DataGridRow<Data>[] {
  if (scope === "page") return table.getRowModel().rows;
  if (scope === "filtered") return table.getSortedRowModel().flatRows;
  const sorted = sortedUnfiltered(table);
  return scope === "selected" ? sorted.filter((row) => row.getIsSelected()) : sorted;
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value !== "";
}

function labelOf<Data extends RowData>(column: DataGridColumn<Data>): string {
  return [column.columnDef.meta?.label, column.columnDef.header].find(isText) ?? column.id;
}

export function valuesOf<Data extends RowData>(
  table: DataGridTable<Data>,
  options: ExportOptions,
): Exported {
  const exported = columnsOf(table, options.columns ?? "visible").filter(
    (column) => utilityOf(column) === undefined && !column.columnDef.meta?.disableExport,
  );
  return {
    headers: exported.map(labelOf),
    rows: rowsOf(table, options.rows ?? "all").map((row) =>
      exported.map(({ id }) => {
        const value = row.getValue(id);
        return options.valueFormatter ? options.valueFormatter(value, id) : value;
      }),
    ),
  };
}

export function textOf(value: unknown): string {
  return value === null || value === undefined ? "" : String(value as string);
}
