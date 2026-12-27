import {
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  metaHelper,
  rowSelectionFeature,
  tableFeatures,
} from "#/src/internal-table-core.ts";
import { solidReactivity } from "#/src/internal-reactivity.ts";
import { createReusingRowModel } from "#/src/internal-reusing-row-model.ts";
import type { DataGridColumnMeta } from "#/src/types.ts";

export const dataGridFeatures = tableFeatures({
  coreReactivityFeature: solidReactivity,
  columnMeta: metaHelper<DataGridColumnMeta>(),
  coreRowModel: createReusingRowModel,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  rowSelectionFeature,
});
