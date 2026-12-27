import { metaHelper, stockFeatures, tableFeatures } from "#/src/internal-table-core.ts";
import { createSolidReactivity } from "#/src/internal-reactivity.ts";
import { createReusingRowModel } from "#/src/internal-reusing-row-model.ts";
import type { DataGridColumnMeta } from "#/src/types.ts";

export function createDataGridFeatures() {
  return tableFeatures({
    ...stockFeatures,
    coreReactivityFeature: createSolidReactivity(),
    columnMeta: metaHelper<DataGridColumnMeta>(),
    coreRowModel: createReusingRowModel,
  });
}
