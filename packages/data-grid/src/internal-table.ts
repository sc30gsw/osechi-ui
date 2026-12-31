import { untrack } from "solid-js";
import { dataGridFeatures } from "#/src/internal-features.ts";
import { liveOptions } from "#/src/internal-live-options.ts";
import {
  constructTable,
  type RowData,
  type Table,
  tableFeatures,
} from "#/src/internal-table-core.ts";
import type { DataGridFeatures, DataGridPagination, DataGridTableOptions } from "#/src/types.ts";

export function createLiveTable<Data extends RowData>(
  given: object,
  own: object,
  passed: () => DataGridTableOptions<Data> | undefined,
  pagination: DataGridPagination,
): Table<DataGridFeatures, Data> {
  const table = untrack(() => {
    const { debugAll, debugTable, initialState } = passed() ?? {};
    return constructTable<DataGridFeatures, Data>({
      data: [],
      columns: [],
      features: tableFeatures(dataGridFeatures),
      debugAll,
      debugTable,
      initialState: { ...initialState, pagination },
    });
  });
  return Object.assign(table, {
    options: liveOptions(table.options, given, own, passed),
    setOptions: () => {
      throw new Error(
        "A data grid's table follows the options of createDataGrid. Change the value that `tableOptions` reads instead of calling `setOptions`.",
      );
    },
  });
}
