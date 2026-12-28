import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import {
  byTestId,
  type FontFamilySection,
  inside,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { DataGrid } = library;

const columns = [{ id: "name", accessorKey: "name", header: "Name" }] as never;

const reads = {
  DataGrid: [
    ["root", theApps, byTestId("DataGrid")],
    ["th", theApps, inside("DataGrid", ".osechi-DataGrid-th")],
    ["td", theApps, inside("DataGrid", ".osechi-DataGrid-td")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const dataGridFontFamily: FontFamilySection = {
  markup: () => <DataGrid data-testid="DataGrid" data={[{ name: "Ada" }]} columns={columns} />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
