import { createMemo } from "solid-js";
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
  isOrderedByHand: () => boolean,
): Partial<TableOptions<DataGridFeatures, Data>> {
  const isOn = () => !isOrderedByHand() && (options.withSorting ?? true);
  const plainSorting = createMemo(() => options.sorting?.map(({ id, desc }) => ({ id, desc })));
  return {
    get enableSorting() {
      return isOn();
    },
    get manualSorting() {
      return isOn() ? options.manualSorting : true;
    },
    get state() {
      const sorting = plainSorting();
      return sorting && { sorting };
    },
  };
}
