import {
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  rowSelectionFeature,
} from "#/src/internal-table-core.ts";
import { solidReactivity } from "#/src/internal-reactivity.ts";
import { createReusingRowModel } from "#/src/internal-reusing-row-model.ts";
import type { DataGridColumnMeta } from "#/src/types.ts";

export const dataGridFeatures = {
  coreReactivityFeature: solidReactivity,
  columnMeta: {} as DataGridColumnMeta,
  coreRowModel: createReusingRowModel,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  rowSelectionFeature,
} as const;
