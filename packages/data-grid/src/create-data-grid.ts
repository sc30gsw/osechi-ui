import type { RowData } from "#/src/internal-table-core.ts";
import { createEffect, createMemo, merge, untrack } from "solid-js";
import { createPlainRecords } from "#/src/internal-records.ts";
import { createSortingOptions } from "#/src/internal-sorting.ts";
import { createLiveTable } from "#/src/internal-table.ts";
import type { DataGridOptions, DataGridStore } from "#/src/types.ts";

function read<Value extends object>(value: Value | (() => Value)): Value {
  return typeof value === "function" ? value() : value;
}

/**
 * The state of a data grid: a table made from records and column definitions, whose rows and cells
 * an app draws.
 *
 * Reads of the table are tracked. Lists keyed by the ids of rows and cells keep their elements while
 * records change, so an edit writes only the text that differs. While a record is the same object at
 * the same place, over the same rows and with the same columns, its row is the same object too. A
 * row's id is its index, after the id of its parent if it has one, unless `getRowId` gives another,
 * so give one when records can move.
 *
 * `data` can be an array that is replaced on each change and never changed itself, or a Solid store
 * that is written in place.
 * A store of many records takes longer to show at first than an array of them.
 *
 * An event handler reads its own writes at once: two calls of `row.toggleSelected()` leave the row as
 * it was. State that `tableOptions.state` holds changes only when the app changes it, and a handler
 * reads it as it was when the event started.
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
  const defaultColumn = createMemo(() => options.tableOptions?.defaultColumn);
  const columns = createMemo(() => {
    const shared = defaultColumn();
    const written = read(options.columns);
    return shared === undefined ? written : [...written];
  });
  const getRowId = createMemo(() => options.getRowId);
  const getSubRows = createMemo(() => options.tableOptions?.getSubRows);
  const { withSorting, forTheTable } = createSortingOptions(options, columns);
  const given = {
    get data() {
      return data();
    },
    get columns() {
      return columns();
    },
    get getRowId() {
      return getRowId();
    },
    get getSubRows() {
      return getSubRows();
    },
  };
  const table = createLiveTable<Data>(merge(given, forTheTable), () => options.tableOptions);
  createEffect(
    data,
    () => {
      untrack(() => table.autoResetSorting());
    },
    { defer: true },
  );
  const getSorting = () => table.atoms.sorting.get();
  return {
    table,
    get size() {
      return options.size ?? "sm";
    },
    get withSorting() {
      return withSorting();
    },
    get sorting() {
      return getSorting();
    },
    getSorting,
  };
}
