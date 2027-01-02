import { dataGridSpec } from "#/spec/DataGrid.ts";
import { dataGridLook } from "#/spec/look/DataGrid.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const dataGridRows = {
  DataGrid: { function: { written: dataGridSpec }, look: { written: dataGridLook } },
  DataGridToolbar: { coveredBy: "DataGrid" },
  DataGridGlobalFilter: { coveredBy: "DataGrid" },
  DataGridClearFilters: { coveredBy: "DataGrid" },
  DataGridFilterChip: { coveredBy: "DataGrid" },
  DataGridNumberFilter: { coveredBy: "DataGrid" },
  DataGridSelectFilter: { coveredBy: "DataGrid" },
  DataGridTextFilter: { coveredBy: "DataGrid" },
  DataGridToggleFilter: { coveredBy: "DataGrid" },
  DataGridFooter: { coveredBy: "DataGrid" },
  DataGridRowCount: { coveredBy: "DataGrid" },
  DataGridSelectionBar: { coveredBy: "DataGrid" },
  DataGridClearSelection: { coveredBy: "DataGrid" },
} as const satisfies RegistryRows;

type Own = typeof dataGridRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
