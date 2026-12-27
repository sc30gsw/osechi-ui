import { type Accessor, createMemo } from "solid-js";
import type { RowData, TableOptions } from "#/src/internal-table-core.ts";
import type { DataGridColumnDef, DataGridFeatures, DataGridOptions } from "#/src/types.ts";

type SortingOptions<Data extends RowData> = Partial<TableOptions<DataGridFeatures, Data>>;

function asksForSorting<Data extends RowData>(
  columns: readonly DataGridColumnDef<Data>[],
): boolean {
  return columns.some(
    (column) =>
      column.enableSorting === true ||
      ("columns" in column && asksForSorting(column.columns ?? [])),
  );
}

export function createSortingOptions<Data extends RowData>(
  options: DataGridOptions<Data>,
  columns: Accessor<readonly DataGridColumnDef<Data>[]>,
) {
  const withSorting = createMemo(() => options.withSorting ?? asksForSorting(columns()));
  const defaultColumn = createMemo(() => ({
    enableSorting: false,
    ...options.tableOptions?.defaultColumn,
  }));
  const state = createMemo(() => {
    const held = options.tableOptions?.state;
    return options.sorting === undefined ? held : { ...held, sorting: options.sorting };
  });
  const forTheTable: SortingOptions<Data> = {
    get defaultColumn() {
      return defaultColumn();
    },
    get enableMultiSort() {
      return options.enableMultiSort;
    },
    get enableSorting() {
      return withSorting() ? undefined : false;
    },
    get enableSortingRemoval() {
      return options.enableSortingRemoval;
    },
    get manualSorting() {
      return withSorting() ? options.manualSorting : true;
    },
    get maxMultiSortColCount() {
      return options.maxMultiSortColCount;
    },
    get onSortingChange() {
      return options.onSortingChange;
    },
    get sortDescFirst() {
      return options.sortDescFirst;
    },
    get state() {
      return state();
    },
  };
  return { withSorting, forTheTable };
}
