import { library } from "#/tests/font-family.ts";
import { dataGridFixtures } from "#/tests/fixtures/DataGrid.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { DataGrid } = library;

export const dataGridTouch: TouchCases = {
  "header of DataGrid that sorts the rows": {
    view: () => <DataGrid {...dataGridFixtures.DataGrid.props} />,
  },
};
