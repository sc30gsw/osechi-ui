import { createMemo, merge } from "solid-js";
import type { RowData, TableOptions } from "#/src/internal-table-core.ts";
import type { DataGridColumnDef, DataGridFeatures, DataGridOptions } from "#/src/types.ts";

export function withSortingDecided<Data extends RowData>(
  columns: readonly DataGridColumnDef<Data>[],
  byDefault: boolean,
): DataGridColumnDef<Data>[] {
  return columns.map((column) => {
    const enableSorting = column.enableSorting ?? byDefault;
    const nested = "columns" in column ? column.columns : undefined;
    return {
      ...column,
      enableSorting,
      ...(nested && { columns: withSortingDecided(nested, byDefault) }),
    };
  }) as DataGridColumnDef<Data>[];
}

export function createSortingOptions<Data extends RowData>(
  options: DataGridOptions<Data>,
): Partial<TableOptions<DataGridFeatures, Data>> {
  const isOn = () => options.withSorting ?? true;
  const plainSorting = createMemo(() => options.sorting?.map(({ id, desc }) => ({ id, desc })));
  const state = createMemo(() => {
    const held = options.tableOptions?.state;
    const sorting = plainSorting();
    return sorting === undefined ? held : merge(held ?? {}, { sorting });
  });
  return {
    get enableMultiSort() {
      return options.enableMultiSort;
    },
    get enableSorting() {
      return isOn();
    },
    get enableSortingRemoval() {
      return options.enableSortingRemoval;
    },
    get manualSorting() {
      return isOn() ? options.manualSorting : true;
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
}
