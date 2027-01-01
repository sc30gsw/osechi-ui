import { type Carrier, requiredContext } from "@osechi/core/authoring";
import { createContext } from "solid-js";
import type { RowData } from "#/src/internal-table-core.ts";
import type { WrittenLabel } from "#/src/internal-labels.ts";
import type { DataGridStore } from "#/src/types.ts";

export type DataGridSubPart =
  | "clearSelection"
  | "globalFilter"
  | "rowCount"
  | "selectionBar"
  | "selectionBarClose"
  | "selectionBarCount"
  | "toolbar";

export type GridControls = Pick<DataGridStore<RowData>, "getRowCounts" | "globalFilter"> & {
  readonly clearSelection: () => void;
  readonly search: (text: string) => void;
  readonly searches: boolean;
  readonly selectedCount: number;
};

type DataGridContextValue = GridControls & {
  readonly label: (name: WrittenLabel) => string;
  readonly carried: Carrier<DataGridSubPart>;
};

export const DataGridContext = createContext<DataGridContextValue | null>(null);

export function useDataGrid(part: string): DataGridContextValue {
  return requiredContext(DataGridContext, "DataGrid")(part);
}
