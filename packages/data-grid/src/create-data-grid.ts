import type { RowData } from "#/src/internal-table-core.ts";
import { createMemo } from "solid-js";
import { createDataGridFeatures } from "#/src/internal-features.ts";
import { createPlainRecords } from "#/src/internal-records.ts";
import { createLiveTable } from "#/src/internal-table.ts";
import type { DataGridFeatures, DataGridOptions, DataGridStore } from "#/src/types.ts";

function read<Value extends object>(value: Value | (() => Value)): Value {
  return typeof value === "function" ? value() : value;
}

/**
 * The state of a data grid: a table made from records and column definitions, whose rows and cells
 * an app or a `DataGrid` draws.
 *
 * Reads of the table are tracked, so what draws one cell runs again only when that cell changes.
 * While a record is the same object at the same place, its row is the same object too. A record that
 * changes gets a new row with the same id, so give `getRowId` when records can move.
 *
 * `data` can be an array that is replaced on each change, or a Solid store that is written in place.
 * A store of many records takes longer to show at first than an array of them.
 *
 * An event handler reads its own writes at once: two calls of `row.toggleSelected()` leave the row as
 * it was. State that `tableOptions.state` holds changes only when the app changes it.
 *
 * ```tsx
 * const [people, setPeople] = createSignal([{ id: "1", name: "Ada" }]);
 * const grid = createDataGrid({
 *   data: people,
 *   columns: [{ accessorKey: "name", header: "Name" }],
 *   getRowId: (person) => person.id,
 * });
 * return (
 *   <For each={grid.table.getRowModel().rows} keyed={(row) => row.id}>
 *     {(row) => <p>{row().getValue("name")}</p>}
 *   </For>
 * );
 * ```
 */
export function createDataGrid<Data extends RowData>(
  options: DataGridOptions<Data>,
): DataGridStore<Data> {
  const data = createPlainRecords(() => read(options.data));
  const columns = createMemo(() => read(options.columns));
  const given = {
    get data() {
      return data();
    },
    get columns() {
      return columns();
    },
    get getRowId() {
      return options.getRowId;
    },
  };
  return {
    table: createLiveTable<DataGridFeatures, Data>(createDataGridFeatures(), {
      given: () => given,
      passed: () => options.tableOptions,
    }),
  };
}
