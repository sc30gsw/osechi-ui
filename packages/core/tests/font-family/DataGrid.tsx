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
