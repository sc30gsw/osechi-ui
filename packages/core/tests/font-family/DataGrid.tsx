import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import {
  byTestId,
  type FontFamilySection,
  inside,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import { twoSelected } from "#/tests/two-selected.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { DataGrid } = library;

const columns = [{ id: "name", accessorKey: "name", header: "Name" }] as never;

const reads = {
  DataGrid: [
    ["root", theApps, byTestId("DataGrid")],
    ["th", theApps, inside("DataGrid", ".osechi-DataGrid-th")],
    ["td", theApps, inside("DataGrid", ".osechi-DataGrid-td")],
  ],
  DataGridToolbar: [["root", theApps, byTestId("DataGrid.Toolbar")]],
  DataGridGlobalFilter: [["root", theApps, byTestId("DataGrid.GlobalFilter")]],
  DataGridClearFilters: [["root", theApps, byTestId("DataGrid.ClearFilters")]],
  DataGridFilterChip: [["root", theApps, byTestId("DataGrid.FilterChip")]],
  DataGridNumberFilter: [["root", theApps, byTestId("DataGrid.NumberFilter")]],
  DataGridSelectFilter: [["root", theApps, byTestId("DataGrid.SelectFilter")]],
  DataGridTextFilter: [["root", theApps, byTestId("DataGrid.TextFilter")]],
  DataGridToggleFilter: [["root", theApps, byTestId("DataGrid.ToggleFilter")]],
  DataGridFooter: [["root", theApps, byTestId("DataGrid.Footer")]],
  DataGridRowCount: [["root", theApps, byTestId("DataGrid.RowCount")]],
  DataGridSelectionBar: [["root", theApps, byTestId("DataGrid.SelectionBar")]],
  DataGridClearSelection: [["root", theApps, byTestId("DataGrid.ClearSelection")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const dataGridFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <DataGrid data-testid="DataGrid" data={[{ name: "Ada" }]} columns={columns} />
      <DataGrid store={twoSelected()}>
        <DataGrid.Toolbar data-testid="DataGrid.Toolbar">
          <DataGrid.GlobalFilter data-testid="DataGrid.GlobalFilter" />
          <DataGrid.ClearFilters data-testid="DataGrid.ClearFilters" />
          <DataGrid.FilterChip label="Name" data-testid="DataGrid.FilterChip" />
          <DataGrid.NumberFilter column="name" data-testid="DataGrid.NumberFilter" />
          <DataGrid.SelectFilter column="name" data-testid="DataGrid.SelectFilter" />
          <DataGrid.TextFilter column="name" data-testid="DataGrid.TextFilter" />
          <DataGrid.ToggleFilter column="name" data-testid="DataGrid.ToggleFilter" />
          <DataGrid.RowCount data-testid="DataGrid.RowCount" />
          <DataGrid.ClearSelection data-testid="DataGrid.ClearSelection" />
        </DataGrid.Toolbar>
        <DataGrid.Footer data-testid="DataGrid.Footer" />
        <DataGrid.SelectionBar data-testid="DataGrid.SelectionBar" floating />
      </DataGrid>
    </>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
