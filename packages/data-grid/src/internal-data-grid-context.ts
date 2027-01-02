import { type Carrier, requiredContext } from "@osechi/core/authoring";
import { createContext } from "solid-js";
import type { GridPages } from "#/src/internal-footer.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { WrittenLabel } from "#/src/internal-labels.ts";
import type { DataGridColumn, DataGridStore } from "#/src/types.ts";

export type DataGridSubPart =
  | "clearSelection"
  | "clearFilters"
  | "filterChip"
  | "filterChipClear"
  | "filterChipControl"
  | "filterChipDropdown"
  | "filterChipLabel"
  | "filterChipOperator"
  | "filterChipValue"
  | "footer"
  | "footerPageSize"
  | "footerPages"
  | "footerPagination"
  | "footerStatus"
  | "globalFilter"
  | "rowCount"
  | "selectionBar"
  | "selectionBarClose"
  | "selectionBarCount"
  | "toolbar";

export type GridControls = Pick<
  DataGridStore<RowData>,
  | "getColumnFilterValue"
  | "getFacetedMinMaxValues"
  | "getFacetedUniqueValues"
  | "getRowCounts"
  | "globalFilter"
  | "setColumnFilter"
  | "size"
> & {
  readonly clearColumnFilters: () => void;
  readonly clearSelection: () => void;
  readonly columnOf: (columnId: string) => DataGridColumn<RowData> | undefined;
  readonly facetCountsOf: (columnId: string) => ReadonlyMap<string, number> | undefined;
  readonly filtersColumns: boolean;
  readonly pages: GridPages;
  readonly search: (text: string) => void;
  readonly searches: boolean;
  readonly selectedCount: number;
  readonly setPage: (pageIndex: number) => void;
  readonly setPageSize: (pageSize: number) => void;
};

type DataGridContextValue = GridControls & {
  readonly label: (name: WrittenLabel) => string;
  readonly carried: Carrier<DataGridSubPart>;
};

export const DataGridContext = createContext<DataGridContextValue | null>(null);

export function useDataGrid(part: string): DataGridContextValue {
  return requiredContext(DataGridContext, "DataGrid")(part);
}
