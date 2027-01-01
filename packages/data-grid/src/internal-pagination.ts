import { createEffect, createMemo, untrack } from "solid-js";
import { selectedCountOf } from "#/src/internal-row-selection.ts";
import { pageAfterAChange } from "#/src/internal-page-decisions.ts";
import { filtersThatAreOn } from "#/src/internal-filtering.ts";
import type { RowData, TableOptions } from "#/src/internal-table-core.ts";
import type {
  DataGridFeatures,
  DataGridOptions,
  DataGridPagination,
  DataGridRowCounts,
  DataGridTable,
} from "#/src/types.ts";

type Pages = {
  readonly initial: DataGridPagination;
  readonly isPaged: () => boolean;
  readonly options: Partial<TableOptions<DataGridFeatures, RowData>>;
};

const anyNumberOfPages = -1;

const atLeastOneRow = (pageSize: number) => (pageSize >= 1 ? pageSize : 1);

export function createPages<Data extends RowData>(options: DataGridOptions<Data>): Pages {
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
    initial: untrack(() => ({
      pageIndex: 0,
      pageSize: atLeastOneRow(options.pageSize ?? 10),
      ...options.tableOptions?.initialState?.pagination,
    })),
    isPaged,
    options: {
      autoResetPageIndex: false,
      get manualPagination() {
        return isPaged() ? options.manualPagination : true;
      },
      get pageCount() {
        const { manualPagination, pageCount, rowCount } = options;
        return (
          pageCount ?? (manualPagination && rowCount === undefined ? anyNumberOfPages : undefined)
        );
      },
      get state() {
        return held();
      },
    },
  };
}

type FollowedPages = {
  readonly isPaged: () => boolean;
  readonly holdsReordered: () => boolean;
};

export function followPages<Data extends RowData>(
  table: DataGridTable<Data>,
  options: DataGridOptions<Data>,
  followed: FollowedPages,
): void {
  const startsAgain = () =>
    options.tableOptions?.autoResetAll ?? options.autoResetPageIndex ?? !options.manualPagination;
  const isHeld = () =>
    options.pagination !== undefined || options.tableOptions?.state?.pagination !== undefined;
  createEffect(
    () =>
      followed.isPaged() && {
        data: table.options.data,
        ...filtersThatAreOn(table),
        page: table.atoms.pagination.get().pageIndex,
        pageCount: table.getPageCount(),
        pageSize: options.pageSize === undefined ? undefined : atLeastOneRow(options.pageSize),
        sorting: JSON.stringify(table.atoms.sorting.get()),
      },
    (now, before) => {
      if (!now) return;
      untrack(() => {
        const { columnFilters, data, globalFilter, page, pageCount, pageSize, sorting } = now;
        const isTurnedOn = before === false && !isHeld();
        const isChanged = !!before && (data !== before.data || sorting !== before.sorting);
        const isSearched =
          !!before &&
          (columnFilters !== before.columnFilters || globalFilter !== before.globalFilter);
        const isReordered = isChanged && data !== before.data && followed.holdsReordered();
        const isResized =
          before !== undefined &&
          pageSize !== undefined &&
          pageSize !== (before && before.pageSize) &&
          pageSize !== table.atoms.pagination.get().pageSize &&
          !isHeld();
        if (isResized) table.setPageSize(pageSize);
        const next = pageAfterAChange(page, {
          pageCount: isResized ? anyNumberOfPages : pageCount,
          startsAgain: isTurnedOn || (((isChanged && !isReordered) || isSearched) && startsAgain()),
        });
        if (next !== page) table.setPageIndex(next);
      });
    },
  );
}

export function rowCountsOf<Data extends RowData>(
  table: DataGridTable<Data>,
  options: DataGridOptions<Data>,
): DataGridRowCounts {
  const countOf = (rows: () => { readonly flatRows: readonly unknown[] }) =>
    options.manualPagination ? (options.rowCount ?? null) : rows().flatRows.length;
  return {
    total: countOf(table.getCoreRowModel),
    filtered: countOf(table.getFilteredRowModel),
    selected: selectedCountOf(table),
    loaded: table.options.data.length,
  };
}
