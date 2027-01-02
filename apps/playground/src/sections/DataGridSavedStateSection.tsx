import { Button } from "@osechi/core";
import {
  createDataGrid,
  createDataGridColumnHelper,
  createDataGridState,
  DataGrid,
} from "@osechi/data-grid";
import { removeLocalStorageValue } from "@osechi/primitives";
import { placeOnPage } from "#/src/section-order.ts";
import {
  dataGridSavedStateId,
  dataGridSavedStateNames,
  type Teapot,
  teapots,
  teapotsKey,
} from "#/src/sections/data-grid-saved-state-setups.ts";

const teapotColumn = createDataGridColumnHelper<Teapot>();

const teapotColumns = teapotColumn.columns([
  teapotColumn.accessor("glaze", { header: "Glaze", enableSorting: true, size: 180 }),
  teapotColumn.accessor("kiln", { header: "Kiln", enableSorting: true, size: 180 }),
  teapotColumn.accessor("made", { header: "Made", enableSorting: true, size: 120 }),
]);

export function DataGridSavedStateSection() {
  const store = createDataGrid<Teapot>({
    data: teapots,
    columns: teapotColumns,
    getRowId: (teapot) => teapot.id,
    pageSize: 3,
    withColumnResizing: true,
    withGlobalFilter: true,
    withRowSelection: true,
  });
  createDataGridState({
    store,
    stateStorageKey: teapotsKey,
    persistedState: [
      "sorting",
      "columnFilters",
      "globalFilter",
      "pagination",
      "columnSizing",
      "rowSelection",
    ],
  });

  return (
    <section id={dataGridSavedStateId} aria-label="Data grid saved state">
      <h2>Data grid saved state</h2>
      <p>Sort the teapots, tick one or turn the page, then load this page again.</p>
      <DataGrid<Teapot> store={store}>
        <DataGrid.Toolbar>
          <DataGrid.GlobalFilter aria-label={dataGridSavedStateNames.search} />
        </DataGrid.Toolbar>
        <DataGrid.Footer />
      </DataGrid>
      <p>
        <Button onClick={() => removeLocalStorageValue({ key: teapotsKey })}>
          {dataGridSavedStateNames.forget}
        </Button>
      </p>
    </section>
  );
}

placeOnPage(DataGridSavedStateSection, 137.8);
