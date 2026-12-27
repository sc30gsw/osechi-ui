import {
  createDataGrid,
  createDataGridColumnHelper,
  type DataGridCell,
  type DataGridRow,
} from "@osechi/data-grid";
import { createSignal, For, onSettled } from "solid-js";
import { Readout } from "#/src/Readout.tsx";
import { placeOnPage } from "#/src/section-order.ts";
import { dataGridNames, type Part, partsOf, sizes } from "#/src/sections/data-grid-setups.ts";

const column = createDataGridColumnHelper<Part>();

const columns = [
  column.accessor("name", { header: "Name" }),
  column.accessor("stock", { header: "In stock" }),
  column.accessor("price", { header: "Price" }),
];

function PartCell(props: { cell: DataGridCell<Part>; onDrawn: () => void }) {
  onSettled(() => {
    props.onDrawn();
  });
  return <td>{String(props.cell.getValue())}</td>;
}

function PartRow(props: { row: DataGridRow<Part>; onCellDrawn: () => void }) {
  return (
    <tr>
      <td>
        <input
          type="checkbox"
          aria-label={`Select ${props.row.original.name}`}
          checked={props.row.getIsSelected()}
          onChange={(event) => props.row.toggleSelected(event.currentTarget.checked)}
        />
      </td>
      <For each={props.row.getVisibleCells()} keyed={(cell) => cell.column.id}>
        {(cell) => <PartCell cell={cell()} onDrawn={props.onCellDrawn} />}
      </For>
    </tr>
  );
}

export function DataGridSection() {
  const [parts, setParts] = createSignal(partsOf(Number(sizes[0])));
  const [drawn, setDrawn] = createSignal(0);
  const { table } = createDataGrid({ data: parts, columns, getRowId: (part) => part.id });
  const receive = () =>
    setParts((all) =>
      all.map((part) => (part.id === "part-3" ? { ...part, stock: part.stock + 1 } : part)),
    );
  const toggleTwice = () => {
    const row = table.getRow("part-1");
    row.toggleSelected();
    row.toggleSelected();
  };

  return (
    <section id="data-grid" aria-label="Data grid">
      <h2>Data grid</h2>
      <p>
        <label for="data-grid-size">{dataGridNames.size}</label>{" "}
        <select
          id="data-grid-size"
          onChange={(event) => setParts(partsOf(Number(event.currentTarget.value)))}
        >
          <For each={sizes}>{(size) => <option>{size}</option>}</For>
        </select>{" "}
        <button type="button" onClick={receive}>
          {dataGridNames.receive}
        </button>{" "}
        <button type="button" onClick={() => setParts((all) => all.toReversed())}>
          {dataGridNames.reverse}
        </button>{" "}
        <button type="button" onClick={toggleTwice}>
          {dataGridNames.toggleTwice}
        </button>
      </p>
      <Readout label={dataGridNames.drawn} value={drawn()} />
      <Readout
        label={dataGridNames.selected}
        value={Object.keys(table.atoms.rowSelection.get()).join(", ") || "none"}
      />
      <table aria-label="Spare parts">
        <thead>
          <tr>
            <th scope="col">Select</th>
            <For each={table.getFlatHeaders()} keyed={(header) => header.id}>
              {(header) => <th scope="col">{String(header().column.columnDef.header)}</th>}
            </For>
          </tr>
        </thead>
        <tbody>
          <For each={table.getRowModel().rows} keyed={(row) => row.id}>
            {(row) => <PartRow row={row()} onCellDrawn={() => setDrawn((count) => count + 1)} />}
          </For>
        </tbody>
      </table>
    </section>
  );
}

placeOnPage(DataGridSection, 136);
