import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridPagination,
} from "@osechi/data-grid";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { peopleOf, type Person } from "#/src/sections/data-grid-component-setups.ts";
import { dataGridFooterId, dataGridFooterNames } from "#/src/sections/data-grid-footer-setups.ts";

const column = createDataGridColumnHelper<Person>();

const columns = column.columns([
  column.accessor("name", { header: "Name" }),
  column.accessor("city", { header: "City" }),
  column.accessor("balance", { header: "Balance", meta: { align: "end" } }),
]);

export function DataGridFooterSection() {
  const [isNarrow, setIsNarrow] = createSignal(false);
  const store = createDataGrid<Person>({
    data: peopleOf(43),
    columns,
    getRowId: (person) => person.id,
    pageSize: 5,
  });
  const [asked, setAsked] = createSignal<DataGridPagination>({ pageIndex: 0, pageSize: 3 });
  const served = createDataGrid<Person>({
    get data() {
      const { pageIndex, pageSize } = asked();
      return peopleOf(8).slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
    },
    columns,
    getRowId: (person) => person.id,
    manualPagination: true,
    get pagination() {
      return asked();
    },
    onPaginationChange: setAsked,
  });
  return (
    <section id={dataGridFooterId} aria-label="Data grid with a footer">
      <h2>Data grid with a footer</h2>
      <p>Go to another page, then choose how many people a page holds.</p>
      <p>
        <label>
          {dataGridFooterNames.width}{" "}
          <select onChange={(event) => setIsNarrow(event.currentTarget.value === "narrow")}>
            <option value="wide">{dataGridFooterNames.wide}</option>
            <option value="narrow">{dataGridFooterNames.narrow}</option>
          </select>
        </label>
      </p>
      <div role="group" aria-label={dataGridFooterNames.grid}>
        <DataGrid<Person> store={store} withScrollArea={false} w={isNarrow() ? 340 : "100%"}>
          <DataGrid.Footer
            ref={refOf("DataGridFooter")}
            pageSizeOptions={[5, 10, 25, 50]}
            paginationProps={{ siblings: 1 }}
            selectProps={{
              comboboxProps: {
                portalProps: { id: dataGridFooterNames.sizes, reuseTargetNode: false },
              },
              withCheckIcon: false,
            }}
          />
        </DataGrid>
      </div>
      <p>This grid asks a server that does not count its people. Arrows go from page to page.</p>
      <div role="group" aria-label={dataGridFooterNames.server}>
        <DataGrid<Person> store={served} withScrollArea={false}>
          <DataGrid.Footer
            hideWithOnePage={false}
            pagination="arrows"
            statusFormat="long"
            withPageSize={false}
          />
        </DataGrid>
      </div>
    </section>
  );
}

placeOnPage(DataGridFooterSection, 137.75);
