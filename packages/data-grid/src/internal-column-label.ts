import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridColumn } from "#/src/types.ts";

function isText(value: unknown): value is string {
  return typeof value === "string" && value !== "";
}

export function columnLabelOf<Data extends RowData>(column: DataGridColumn<Data>): string {
  return [column.columnDef.meta?.label, column.columnDef.header].find(isText) ?? column.id;
}
