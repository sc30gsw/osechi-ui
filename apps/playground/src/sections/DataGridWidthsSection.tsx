import {
  autosizeColumns,
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridColumnSizing,
} from "@osechi/data-grid";
import { createSignal } from "solid-js";
import { Readout } from "#/src/Readout.tsx";
import { placeOnPage } from "#/src/section-order.ts";
import { type Invoice, invoices } from "#/src/sections/data-grid-component-setups.ts";
import { dataGridWidthsId, dataGridWidthsNames } from "#/src/sections/data-grid-widths-setups.ts";

const column = createDataGridColumnHelper<Invoice>();

const columns = column.columns([
  column.accessor("number", { header: "Number", size: 120, enableResizing: false }),
  column.accessor("note", { header: "Note", size: 120, minSize: 80, maxSize: 320 }),
  column.accessor("total", { header: "Total", size: 120 }),
]);

export function DataGridWidthsSection() {
  const [sizing, setSizing] = createSignal<DataGridColumnSizing>({});
  const [live, setLive] = createSignal(false);
  const [last, setLast] = createSignal(true);
  let root!: HTMLDivElement;
  const store = createDataGrid<Invoice>({
    data: invoices,
    columns,
    getRowId: (invoice) => invoice.number,
    onColumnSizingChange: setSizing,
    get columnSizing() {
      return sizing();
    },
    get columnResizeMode() {
      return live() ? "onChange" : "onEnd";
    },
  });

  return (
    <section id={dataGridWidthsId} aria-label="Data grid column widths">
      <h2>Data grid column widths</h2>
      <p>
        Drag the right edge of a header to change the width of its column, between 80 and 320 pixels
        for the notes. A double press on the edge fits the column to what it shows. The numbers keep
        their width.
      </p>
      <p>
        <label>
          <input type="checkbox" onChange={(event) => setLive(event.currentTarget.checked)} />{" "}
          {dataGridWidthsNames.live}
        </label>{" "}
        <label>
          <input
            type="checkbox"
            checked={last()}
            onChange={(event) => setLast(event.currentTarget.checked)}
          />{" "}
          {dataGridWidthsNames.last}
        </label>{" "}
        <button type="button" onClick={() => autosizeColumns(store.table, root)}>
          {dataGridWidthsNames.fit}
        </button>{" "}
        <button type="button" onClick={() => setSizing({})}>
          {dataGridWidthsNames.forget}
        </button>
      </p>
      <Readout
        label={dataGridWidthsNames.widths}
        value={
          Object.entries(store.columnSizing)
            .map(([id, width]) => `${id} ${width}`)
            .join(", ") || "none"
        }
      />
      <DataGrid<Invoice>
        ref={(element) => {
          root = element;
        }}
        store={store}
        withLastColumnResizing={last()}
        withScrollArea={false}
      />
    </section>
  );
}

placeOnPage(DataGridWidthsSection, 137.5);
