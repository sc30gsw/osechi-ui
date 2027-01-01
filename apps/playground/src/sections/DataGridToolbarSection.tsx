import { Button } from "@osechi/core";
import { createDataGrid, createDataGridColumnHelper, DataGrid } from "@osechi/data-grid";
import { createSignal, For } from "solid-js";
import { Readout } from "#/src/Readout.tsx";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { peopleOf, type Person } from "#/src/sections/data-grid-component-setups.ts";
import {
  dataGridToolbarId,
  dataGridToolbarNames,
} from "#/src/sections/data-grid-toolbar-setups.ts";

const column = createDataGridColumnHelper<Person>();

const columns = column.columns([
  column.accessor("name", { header: "Name" }),
  column.accessor("city", { header: "City" }),
  column.accessor("balance", { header: "Balance", meta: { align: "end" } }),
]);

const firstPerson = "person-1";

const placements = ["replaces", "under", "window"] as const;

export function DataGridToolbarSection() {
  const [placement, setPlacement] = createSignal<(typeof placements)[number]>("replaces");
  const [paid, setPaid] = createSignal("");
  const store = createDataGrid<Person>({
    data: peopleOf(5),
    columns,
    getRowId: (person) => person.id,
    withGlobalFilter: true,
    withRowSelection: true,
  });
  const chosen = createDataGrid<Person>({
    data: peopleOf(3),
    columns,
    getRowId: (person) => person.id,
    withRowSelection: true,
    tableOptions: { initialState: { rowSelection: { [firstPerson]: true } } },
  });
  const pay = () => {
    const chosen = store.table.getSelectedRowModel().rows;
    setPaid(chosen.map((row) => row.original.name).join(", "));
    store.table.resetRowSelection(true);
  };

  return (
    <section id={dataGridToolbarId} aria-label="Data grid with a toolbar">
      <h2>Data grid with a toolbar</h2>
      <p>Search in the toolbar, then choose people and pay them from the bar.</p>
      <p>
        <label>
          {dataGridToolbarNames.placement}{" "}
          <select
            onChange={(event) =>
              setPlacement(
                placements.find((each) => each === event.currentTarget.value) ?? "replaces",
              )
            }
          >
            <For each={placements}>
              {(each) => <option value={each}>{dataGridToolbarNames[each]}</option>}
            </For>
          </select>
        </label>
      </p>
      <Readout label={dataGridToolbarNames.paid} value={paid()} />
      <div role="group" aria-label={dataGridToolbarNames.grid}>
        <DataGrid<Person> store={store} withScrollArea={false}>
          <DataGrid.Toolbar ref={refOf("DataGridToolbar")}>
            <DataGrid.GlobalFilter
              ref={refOf("DataGridGlobalFilter")}
              placeholder={dataGridToolbarNames.search}
              textInputProps={{ autocomplete: "off" }}
            />
            <DataGrid.RowCount ref={refOf("DataGridRowCount")} />
          </DataGrid.Toolbar>
          <DataGrid.SelectionBar
            closeButtonProps={{ title: dataGridToolbarNames.clear }}
            floating={placement() !== "replaces"}
            floatingPosition={placement() === "window" ? "viewport" : "grid"}
          >
            <Button size="compact-xs" variant="light" onClick={pay}>
              {dataGridToolbarNames.pay}
            </Button>
          </DataGrid.SelectionBar>
        </DataGrid>
      </div>
      <p>
        This grid starts with a choice, and its bar has a button in words in place of the cross.
      </p>
      <DataGrid<Person> store={chosen} withScrollArea={false}>
        <DataGrid.SelectionBar ref={refOf("DataGridSelectionBar")} withCloseButton={false}>
          <DataGrid.ClearSelection ref={refOf("DataGridClearSelection")}>
            {dataGridToolbarNames.none}
          </DataGrid.ClearSelection>
        </DataGrid.SelectionBar>
      </DataGrid>
    </section>
  );
}

placeOnPage(DataGridToolbarSection, 137.7);
