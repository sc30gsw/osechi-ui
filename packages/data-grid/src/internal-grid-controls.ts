import { createMemo } from "solid-js";
import type { GridControls } from "#/src/internal-data-grid-context.ts";
import { selectedCountOf } from "#/src/internal-row-selection.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridStore } from "#/src/types.ts";

export function createGridControls<Data extends RowData>(
  store: () => DataGridStore<Data>,
): GridControls {
  const selectedCount = createMemo(() => selectedCountOf(store().table));
  const pages = createMemo(() => {
    const { pagination, table, withPagination } = store();
    const { manualPagination, pageCount, rowCount } = table.options;
    const isOnServer = withPagination && manualPagination === true;
    const isCounted = !isOnServer || rowCount !== undefined;
    const ofRows = isCounted ? Math.ceil(table.getRowCount() / pagination.pageSize) : undefined;
    return {
      ...pagination,
      isPaged: withPagination,
      pageCount: pageCount !== undefined && pageCount >= 0 ? pageCount : ofRows,
      rowCount: isCounted ? table.getRowCount() : undefined,
      hasFullPage: table.options.data.length >= pagination.pageSize,
    };
  });
  return {
    clearSelection: () => {
      store().table.resetRowSelection(true);
    },
    getRowCounts: () => store().getRowCounts(),
    get pages() {
      return pages();
    },
    setPage: (pageIndex) => store().table.setPageIndex(pageIndex),
    setPageSize: (pageSize) => store().table.setPageSize(pageSize),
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
