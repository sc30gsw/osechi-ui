import {
  copyToClipboard,
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type ExportRowScope,
  exportToCsv,
  exportToExcel,
  exportToPrint,
  formatCsv,
} from "@osechi/data-grid";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import { type Invoice, invoices } from "#/src/sections/data-grid-component-setups.ts";
import {
  dataGridExportsId,
  dataGridExportsNames,
} from "#/src/sections/data-grid-exports-setups.ts";

const column = createDataGridColumnHelper<Invoice>();

const columns = column.columns([
  column.accessor("number", { header: "Number", enableSorting: true }),
  column.accessor("note", { header: "Note" }),
  column.accessor("total", { header: "Total", enableSorting: true }),
]);

export function DataGridExportsSection() {
  const [onlySelected, setOnlySelected] = createSignal(false);
  const [copied, setCopied] = createSignal("");
  const store = createDataGrid<Invoice>({
    data: invoices,
    columns,
    getRowId: (invoice) => invoice.number,
    withRowSelection: true,
  });
  const rows = (): ExportRowScope => (onlySelected() ? "selected" : "all");

  return (
    <section id={dataGridExportsId} aria-label="Data grid exports">
      <h2>Data grid exports</h2>
      <p>
        Save the rows as a file, print them or copy them. They go out in the order of the sorting,
        without the boxes.
      </p>
      <p>
        <label>
          <input
            type="checkbox"
            onChange={(event) => setOnlySelected(event.currentTarget.checked)}
          />{" "}
          {dataGridExportsNames.selected}
        </label>{" "}
        <button
          type="button"
          onClick={() => exportToCsv(store.table, { fileName: "invoices", rows: rows() })}
        >
          {dataGridExportsNames.csv}
        </button>{" "}
        <button
          type="button"
          onClick={() =>
            exportToExcel(store.table, {
              fileName: "invoices",
              rows: rows(),
              sheetName: "Invoices",
            })
          }
        >
          {dataGridExportsNames.excel}
        </button>{" "}
        <button
          type="button"
          onClick={() =>
            exportToPrint(store.table, { rows: rows(), title: dataGridExportsNames.title })
          }
        >
          {dataGridExportsNames.print}
        </button>{" "}
        <button
          type="button"
          onClick={() => {
            copyToClipboard(store.table, { rows: rows() }).then(
              () => setCopied(dataGridExportsNames.copied),
              () => setCopied(dataGridExportsNames.refused),
            );
          }}
        >
          {dataGridExportsNames.copy}
        </button>
        <span role="status">{copied()}</span>
      </p>
      <DataGrid<Invoice> store={store} withScrollArea={false} />
      <p>{dataGridExportsNames.text}:</p>
      <pre role="status" aria-label={dataGridExportsNames.text}>
        {formatCsv(store.table, { rows: rows() })}
      </pre>
    </section>
  );
}

placeOnPage(DataGridExportsSection, 137.7);
