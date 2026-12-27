import {
  createSortedRowModel,
  type RowData,
  type RowModel,
  type Table,
} from "#/src/internal-table-core.ts";
import type { DataGridFeatures } from "#/src/types.ts";

type AnyTable = Table<DataGridFeatures, RowData>;

export function createSortedRows(table: AnyTable): () => RowModel<DataGridFeatures, RowData> {
  return createSortedRowModel<DataGridFeatures, RowData>()(table);
}
