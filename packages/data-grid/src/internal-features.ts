import { metaHelper, stockFeatures, tableFeatures } from "#/src/internal-table-core.ts";
import { createReusingRowModel } from "#/src/internal-reusing-row-model.ts";
import type { DataGridColumnMeta } from "#/src/types.ts";

export function createDataGridFeatures() {
  return tableFeatures({
    ...stockFeatures,
    columnMeta: metaHelper<DataGridColumnMeta>(),
    coreRowModel: createReusingRowModel,
  });
}
