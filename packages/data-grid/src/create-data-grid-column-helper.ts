import { createColumnHelper, type RowData } from "#/src/internal-table-core.ts";
import type { DataGridColumnHelper, DataGridFeatures } from "#/src/types.ts";

/**
 * Functions that write the columns of one type of record, so that each `cell` and `getValue()` has
 * the type of its field. Give the columns of a group through `column.columns([...])`, which keeps
 * the type of each.
 *
 * ```ts
 * const column = createDataGridColumnHelper<{ name: string; price: number }>();
 * const columns = [
 *   column.accessor("name", { header: "Name" }),
 *   column.accessor("price", { header: "Price", cell: (info) => `$${info.getValue()}` }),
 * ];
 * ```
 */
export function createDataGridColumnHelper<Data extends RowData>(): DataGridColumnHelper<Data> {
  return createColumnHelper<DataGridFeatures, Data>();
}
