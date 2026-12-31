import { createDirection } from "@osechi/core";
import { createMemo } from "solid-js";
import type { RowData, TableOptions } from "#/src/internal-table-core.ts";
import type {
  DataGridColumnSizing,
  DataGridFeatures,
  DataGridOptions,
  DataGridTable,
} from "#/src/types.ts";

type ColumnSizing = {
  readonly isResizable: () => boolean;
  readonly options: Partial<TableOptions<DataGridFeatures, RowData>>;
};

export function widthWithinLimits<Data extends RowData>(
  table: DataGridTable<Data>,
  id: string,
  width: number,
): number {
  const { minSize = 0, maxSize = Infinity } = table.getColumn(id)?.columnDef ?? {};
  return Math.min(Math.max(minSize, width), maxSize);
}

export function createColumnSizing<Data extends RowData>(
  options: DataGridOptions<Data>,
): ColumnSizing {
  const { dir } = createDirection();
  const isResizable = createMemo(
    () =>
      options.withColumnResizing ??
      (options.columnSizing !== undefined ||
        options.onColumnSizingChange !== undefined ||
        options.columnResizeMode !== undefined),
  );
  const held = createMemo(
    () =>
      options.columnSizing && {
        columnSizing: { ...options.columnSizing } as DataGridColumnSizing,
      },
  );
  return {
    isResizable,
    options: {
      get enableColumnResizing() {
        return isResizable();
      },
      get columnResizeMode() {
        return options.columnResizeMode ?? "onEnd";
      },
      get columnResizeDirection() {
        return options.columnResizeDirection ?? dir();
      },
      get state() {
        return held();
      },
    },
  };
}
