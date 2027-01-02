import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridColumn,
} from "@osechi/data-grid";
import { createSignal, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import { peopleOf, type Person } from "#/src/sections/data-grid-component-setups.ts";
import {
  columnSides,
  dataGridPinsId,
  dataGridPinsNames,
  rowPlaces,
} from "#/src/sections/data-grid-pins-setups.ts";

const column = createDataGridColumnHelper<Person>();

const columns = column.columns([
  column.accessor("name", { header: "Name", size: 140 }),
  column.accessor("id", { header: "Id", size: 260 }),
  column.accessor("city", { header: "City", size: 260 }),
  column.accessor("balance", { header: "Balance", size: 120 }),
]);

const isColumnSide = (side: string): side is "start" | "end" =>
  side === columnSides.start || side === columnSides.end;

const isRowPlace = (place: string): place is "top" | "bottom" =>
  place === rowPlaces.top || place === rowPlaces.bottom;

export function DataGridPinsSection() {
  const [sticky, setSticky] = createSignal(true);
  const [room, setRoom] = createSignal(false);
  const store = createDataGrid<Person>({
    data: peopleOf(20),
    columns,
    getRowId: (person) => person.id,
    withColumnPinning: true,
    withRowPinning: true,
    withRowSelection: true,
  });
  const pinColumn = (pinned: DataGridColumn<Person> | undefined, side: string) =>
    pinned?.pin(isColumnSide(side) ? side : false);

  return (
    <section id={dataGridPinsId} aria-label="Data grid pins">
      <h2>Data grid pins</h2>
      <p>
        Pin a column to a side or a person over or under the others, then scroll. What is pinned
        stays in view, and so does the header.
      </p>
      <p>
        <label>
          <input
            type="checkbox"
            checked={sticky()}
            onChange={(event) => setSticky(event.currentTarget.checked)}
          />{" "}
          {dataGridPinsNames.sticky}
        </label>{" "}
        <label>
          <input
            type="checkbox"
            checked={room()}
            onChange={(event) => setRoom(event.currentTarget.checked)}
          />{" "}
          {dataGridPinsNames.room}
        </label>{" "}
        <label>
          {dataGridPinsNames.name}{" "}
          <select
            onChange={(event) =>
              pinColumn(store.table.getColumn("name"), event.currentTarget.value)
            }
          >
            <For each={Object.values(columnSides)}>{(side) => <option>{side}</option>}</For>
          </select>
        </label>{" "}
        <label>
          {dataGridPinsNames.balance}{" "}
          <select
            onChange={(event) =>
              pinColumn(store.table.getColumn("balance"), event.currentTarget.value)
            }
          >
            <For each={Object.values(columnSides)}>{(side) => <option>{side}</option>}</For>
          </select>
        </label>{" "}
        <label>
          {dataGridPinsNames.row}{" "}
          <select
            onChange={({ currentTarget: { value } }) =>
              store.table.getRow("person-5").pin(isRowPlace(value) ? value : false)
            }
          >
            <For each={Object.values(rowPlaces)}>{(place) => <option>{place}</option>}</For>
          </select>
        </label>
      </p>
      <div style={{ "max-width": "32rem" }}>
        <DataGrid<Person>
          store={store}
          height={260}
          stickyHeader={sticky()}
          stickyHeaderOffset={room() ? 12 : 0}
        />
      </div>
    </section>
  );
}

placeOnPage(DataGridPinsSection, 137.55);
