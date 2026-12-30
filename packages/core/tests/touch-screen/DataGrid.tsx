import { library } from "#/tests/font-family.ts";
import { dataGridFixtures } from "#/tests/fixtures/DataGrid.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { DataGrid } = library;

export const dataGridTouch: TouchCases = {
  "header of DataGrid that sorts the rows": {
    view: () => <DataGrid {...dataGridFixtures.DataGrid.props} />,
  },
  ...Object.fromEntries(
    (
      [
        ["lights up under a mouse", { highlightOnHover: true }],
        ["is selected by a press", { selectOnRowClick: true }],
        ["is striped and lights up", { highlightOnHover: true, striped: true }],
      ] as const
    ).map(([row, props]) => [
      `row of DataGrid that ${row}`,
      {
        view: () => (
          <DataGrid {...dataGridFixtures.DataGrid.props} data={[{ name: "Ada" }]} {...props} />
        ),
        checksOnly: "look",
        drawn: "tr[data-row-id]",
        pressable: "tbody tr",
      } as const,
    ]),
  ),
};
