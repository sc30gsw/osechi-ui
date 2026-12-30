import { createEffect, createMemo, untrack } from "solid-js";
import { pageAfterAChange } from "#/src/internal-page-decisions.ts";
import type { RowData, TableOptions } from "#/src/internal-table-core.ts";
import type {
  DataGridFeatures,
  DataGridOptions,
  DataGridPagination,
  DataGridRowCounts,
  DataGridTable,
} from "#/src/types.ts";

type Pages = Partial<TableOptions<DataGridFeatures, RowData>> & {
  readonly initialPagination: DataGridPagination;
  readonly withPagination: boolean;
};

function hasUnknownPageCount({
  manualPagination,
  pageCount,
  rowCount,
}: Pick<DataGridOptions<RowData>, "manualPagination" | "pageCount" | "rowCount">): boolean {
  return (
    manualPagination === true &&
    rowCount === undefined &&
    (pageCount === undefined || pageCount < 0)
  );
}

export function createPaginationOptions<Data extends RowData>(
  options: DataGridOptions<Data>,
): Pages {
  const isPaged = createMemo(
    () =>
      options.manualPagination === true ||
      [
        options.pagination,
        options.onPaginationChange,
        options.pageSize,
        options.pageCount,
        options.rowCount,
      ].some((given) => given !== undefined),
  );
  const held = createMemo(() => options.pagination && { pagination: { ...options.pagination } });
  return {
    autoResetPageIndex: false,
    initialPagination: untrack(() => ({
      pageIndex: 0,
      pageSize: options.pageSize ?? 10,
      ...options.tableOptions?.initialState?.pagination,
    })),
    get manualPagination() {
      return isPaged() ? options.manualPagination : true;
    },
    get state() {
      return held();
    },
    get withPagination() {
      return isPaged();
    },
  };
}

export function followPages<Data extends RowData>(
  table: DataGridTable<Data>,
  options: DataGridOptions<Data>,
  pages: Pages,
): void {
  const startsAgain = () =>
    options.tableOptions?.autoResetAll ?? options.autoResetPageIndex ?? !options.manualPagination;
  const isHeld = () =>
    options.pagination !== undefined || options.tableOptions?.state?.pagination !== undefined;
  createEffect(
    () => ({ isPaged: pages.withPagination, pageSize: options.pageSize }),
    ({ isPaged, pageSize }, before) => {
      untrack(() => {
        if (before === undefined || !isPaged || pageSize === undefined || isHeld()) return;
        if (!before.isPaged) table.setPagination({ pageIndex: 0, pageSize });
        else if (pageSize !== before.pageSize) table.setPageSize(pageSize);
      });
    },
  );
  createEffect(
    () => ({
      page: table.atoms.pagination.get().pageIndex,
      pageCount: pages.withPagination && !hasUnknownPageCount(options) ? table.getPageCount() : 0,
      rows: table.getSortedRowModel(),
    }),
    ({ page, pageCount, rows }, before) => {
      untrack(() => {
        if (!pages.withPagination) return;
        const isChanged = before !== undefined && rows !== before.rows;
        const next = pageAfterAChange(page, { pageCount, startsAgain: isChanged && startsAgain() });
        if (next !== page) table.setPageIndex(next);
      });
    },
  );
}

export function rowCountsOf<Data extends RowData>(
  table: DataGridTable<Data>,
  options: DataGridOptions<Data>,
): DataGridRowCounts {
  const total = options.manualPagination
    ? (options.rowCount ?? null)
    : table.getCoreRowModel().flatRows.length;
  return {
    total,
    filtered: total,
    selected: Object.values(table.atoms.rowSelection.get()).filter(Boolean).length,
    loaded: table.options.data.length,
  };
}
