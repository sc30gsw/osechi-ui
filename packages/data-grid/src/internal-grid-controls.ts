import { createMemo } from "solid-js";
import type { GridControls } from "#/src/internal-data-grid-context.ts";
import { selectedCountOf } from "#/src/internal-row-selection.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridStore } from "#/src/types.ts";

export function createGridControls<Data extends RowData>(
  store: () => DataGridStore<Data>,
): GridControls {
  const selectedCount = createMemo(() => selectedCountOf(store().table));
  return {
    clearSelection: () => {
      store().table.resetRowSelection(true);
    },
    getRowCounts: () => store().getRowCounts(),
    get globalFilter() {
      return store().globalFilter;
    },
    search: (text) => store().table.setGlobalFilter(text),
    get searches() {
      return store().table.options.enableGlobalFilter === true;
    },
    get selectedCount() {
      return selectedCount();
    },
  };
}
