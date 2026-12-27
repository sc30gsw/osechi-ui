import { untrack } from "solid-js";
import { createDataGridFeatures } from "#/src/internal-features.ts";
import { liveOptions } from "#/src/internal-live-options.ts";
import { constructTable, type RowData, type Table } from "#/src/internal-table-core.ts";
import type { DataGridFeatures, DataGridTableOptions } from "#/src/types.ts";

type LiveTableOptions<Data extends RowData> = {
  given: () => object;
  passed: () => DataGridTableOptions<Data> | undefined;
};

export function createLiveTable<Data extends RowData>(
  sources: LiveTableOptions<Data>,
): Table<DataGridFeatures, Data> {
  const table = untrack(() =>
    constructTable<DataGridFeatures, Data>({
      data: [],
      columns: [],
      manualExpanding: true,
      manualFiltering: true,
      manualGrouping: true,
      manualPagination: true,
      manualSorting: true,
      features: createDataGridFeatures(),
      initialState: sources.passed()?.initialState,
    }),
  );
  return Object.assign(table, {
    options: liveOptions(table.options, [sources.given, sources.passed]),
    setOptions: () => {
      throw new Error(
        "A data grid's table follows the options of createDataGrid. Change the value that `tableOptions` reads instead of calling `setOptions`.",
      );
    },
  });
}
