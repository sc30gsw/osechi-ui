import { createDataGrid, createDataGridColumnHelper, DataGrid } from "@osechi/data-grid";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import { peopleOf, type Person } from "#/src/sections/data-grid-component-setups.ts";
import {
  dataGridExpansionId,
  dataGridExpansionNames,
  type Folder,
  folders,
} from "#/src/sections/data-grid-expansion-setups.ts";

const personColumn = createDataGridColumnHelper<Person>();

const personColumns = personColumn.columns([
  personColumn.accessor("name", { header: "Name", size: 180 }),
  personColumn.accessor("city", { header: "City", size: 160 }),
]);

const folderColumn = createDataGridColumnHelper<Folder>();

const folderColumns = folderColumn.columns([
  folderColumn.accessor("name", { header: "Folder", size: 260 }),
  folderColumn.accessor("files", { header: "Files", size: 100, meta: { align: "end" } }),
]);

export function DataGridExpansionSection() {
  const [tinted, setTinted] = createSignal(false);
  const [byPress, setByPress] = createSignal(false);
  const [lines, setLines] = createSignal(true);
  const people = createDataGrid<Person>({
    data: peopleOf(4),
    columns: personColumns,
    getRowId: (person) => person.id,
    withRowExpansion: true,
  });
  const tree = createDataGrid<Folder>({
    data: folders,
    columns: folderColumns,
    getRowId: (folder) => folder.path,
    getSubRows: (folder) => folder.children,
  });

  return (
    <section id={dataGridExpansionId} aria-label="Data grid expansion">
      <h2>Data grid expansion</h2>
      <p>
        Open a person to read more about them, or a folder to see what is in it. Enter does the same
        for the row that has focus.
      </p>
      <p>
        <label>
          <input type="checkbox" onChange={(event) => setTinted(event.currentTarget.checked)} />{" "}
          {dataGridExpansionNames.tinted}
        </label>{" "}
        <label>
          <input type="checkbox" onChange={(event) => setByPress(event.currentTarget.checked)} />{" "}
          {dataGridExpansionNames.byPress}
        </label>{" "}
        <label>
          <input
            type="checkbox"
            checked={lines()}
            onChange={(event) => setLines(event.currentTarget.checked)}
          />{" "}
          {dataGridExpansionNames.lines}
        </label>
      </p>
      <div role="group" aria-label={dataGridExpansionNames.panels}>
        <DataGrid<Person>
          store={people}
          expandOnRowClick={byPress()}
          withTintedExpandedRows={tinted()}
          renderExpandedRow={(open) => (
            <p>
              {open.row.original.name} lives in {open.row.original.city} and has{" "}
              {open.row.original.balance} left.
            </p>
          )}
        />
      </div>
      <div role="group" aria-label={dataGridExpansionNames.folders}>
        <DataGrid<Folder> store={tree} withTreeLines={lines()} />
      </div>
    </section>
  );
}

placeOnPage(DataGridExpansionSection, 137.6);
