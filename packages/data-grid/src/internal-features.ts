import {
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_alphanumericCaseSensitive,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  sortFn_textCaseSensitive,
} from "#/src/internal-table-core.ts";
import { solidReactivity } from "#/src/internal-reactivity.ts";
import { createReusingRowModel } from "#/src/internal-reusing-row-model.ts";
import { createSortedRows } from "#/src/internal-sorted-row-model.ts";
import type { DataGridColumnMeta } from "#/src/types.ts";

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
