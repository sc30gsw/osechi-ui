import {
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createSortedRowModel,
  type RowData,
  type RowModel,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_alphanumericCaseSensitive,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  sortFn_textCaseSensitive,
  type Table,
} from "#/src/internal-table-core.ts";
import { solidReactivity } from "#/src/internal-reactivity.ts";
import { createReusingRowModel } from "#/src/internal-reusing-row-model.ts";
import type { DataGridColumnMeta, DataGridFeatures } from "#/src/types.ts";

function createSortedRows(
  table: Table<DataGridFeatures, RowData>,
): () => RowModel<DataGridFeatures, RowData> {
  return createSortedRowModel<DataGridFeatures, RowData>()(table);
}

export const dataGridFeatures = {
  coreReactivityFeature: solidReactivity,
  columnMeta: {} as DataGridColumnMeta,
  coreRowModel: createReusingRowModel,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortedRowModel: createSortedRows,
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    alphanumericCaseSensitive: sortFn_alphanumericCaseSensitive,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
    textCaseSensitive: sortFn_textCaseSensitive,
  },
} as const;
