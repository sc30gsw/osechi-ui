import type { RowData, Table } from "#/src/internal-table-core.ts";
import { createEffect, createMemo, merge, untrack } from "solid-js";
import { createFilteringOptions, facetedValuesOf, withFilter } from "#/src/internal-filtering.ts";
import { createColumnSizing } from "#/src/internal-column-sizing.ts";
import { createExpansion } from "#/src/internal-expansion.ts";
import { createPlainRecords } from "#/src/internal-records.ts";
import { createPinning, followRowsAsShown } from "#/src/internal-pinning.ts";
import { createPages, followPages, rowCountsOf } from "#/src/internal-pagination.ts";
import { createHeldRowSelection } from "#/src/internal-row-selection.ts";
import { createSortingOptions, withSortingDecided } from "#/src/internal-sorting.ts";
import { createLiveTable } from "#/src/internal-table.ts";
import { utilityColumns } from "#/src/internal-utility-columns.ts";
import type { DataGridFeatures, DataGridOptions, DataGridStore } from "#/src/types.ts";

function read<Value extends object>(value: Value | (() => Value)): Value {
  return typeof value === "function" ? value() : value;
}

/**
 * The state of a data grid: a table made from records and column definitions, whose rows and cells
 * an app draws.
 *
 * Reads of the table are tracked. Lists keyed by the ids of rows and cells keep their elements while
 * records change, so an edit writes only the text that differs. While a record is the same object at
 * the same place, over the same rows and with the same columns, its row is the same object too,
 * unless a sort moves the rows under it. A row's id is its index, after the id of its parent if it
 * has one, unless `getRowId` gives another, so give one when records can move.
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
  const written = createMemo(() => read(options.columns));
  const size = () => options.size ?? "sm";
  const withRowSelection = createMemo(
    () =>
      options.withRowSelection ??
      (options.rowSelection !== undefined || options.onRowSelectionChange !== undefined),
  );
  const getSubRows = createMemo(
    () =>
      (options.getSubRows ?? options.tableOptions?.getSubRows) as
        | ((record: Data, index: number) => Data[] | undefined)
        | undefined,
  );
  const isTree = () => typeof getSubRows() === "function";
  const pages = createPages(options);
  const expansion = createExpansion(options, {
    subRows: isTree,
    pages: () => pages.isPaged() && !options.manualPagination,
  });
  const withRowNumbers = createMemo(() => options.withRowNumbers ?? false);
  const withRowReorder = createMemo(
    () => !isTree() && (options.withRowReorder ?? options.onRowOrderChange !== undefined),
  );
  const utilities = createMemo(() =>
    utilityColumns<Data>({
      reorder: withRowReorder(),
      select: withRowSelection(),
      expand: expansion.expandsRows() && !expansion.isTree(),
      rowNumber: withRowNumbers(),
    }),
  );
  const columns = createMemo(() => [
    ...utilities(),
    ...withSortingDecided(written(), defaultColumn()?.enableSorting ?? false),
  ]);
  const columnSizing = createColumnSizing(options);
  const sorting = createSortingOptions(options, withRowReorder);
  const filtering = createFilteringOptions(options, written);
  const pinning = createPinning(options, {
    utilities: () => utilities().flatMap(({ id }) => id ?? []),
    columnPinning: () => table.baseAtoms.columnPinning.get(),
  });
  const rowSelection = createHeldRowSelection(options);
  const state = createMemo(() =>
    merge(
      options.tableOptions?.state ?? {},
      columnSizing.options.state,
      sorting.state,
      filtering.state,
      pages.options.state,
      rowSelection(),
      expansion.options.state,
      pinning.options.state,
    ),
  );
  const getRowId = createMemo(() => options.getRowId);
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
    get state() {
      return state();
    },
  };
  const table: Table<DataGridFeatures, Data> = createLiveTable<Data>(
    merge(
      columnSizing.options,
      sorting,
      filtering,
      pages.options,
      pinning.options,
      expansion.options,
      given,
    ),
    options,
    () => options.tableOptions,
    pages.initial,
  );
  const rowIds = () => table.getCoreRowModel().rows.map(({ id }) => id);
  let reordered: ReadonlySet<string> | undefined;
  const holdsReordered = () => {
    if (reordered === undefined) return false;
    const ids = new Set(rowIds());
    const isSame = ids.size === reordered.size && [...reordered].every((id) => ids.has(id));
    if (!isSame) reordered = undefined;
    return isSame;
  };
  const onRowOrderChange = createMemo(() => {
    const given = options.onRowOrderChange;
    return (
      given &&
      ((records: Data[]) => {
        reordered = new Set(untrack(rowIds));
        given(records);
      })
    );
  });
  followPages(table, options, { isPaged: pages.isPaged, holdsReordered });
  followRowsAsShown(table, pinning.pinsRows);
  createEffect(
    data,
    () => {
      untrack(() => table.autoResetSorting());
    },
    { defer: true },
  );
  const facetsOf = <Facets>(facets: () => Facets) => (options.withFaceting ? facets() : undefined);
  return {
    table,
    get columnFilters() {
      return table.atoms.columnFilters.get();
    },
    get globalFilter() {
      return table.atoms.globalFilter.get();
    },
    get withFiltering() {
      return Boolean(table.options.enableColumnFilters);
    },
    get withGlobalFilter() {
      return Boolean(table.options.enableGlobalFilter);
    },
    get withFaceting() {
      return Boolean(options.withFaceting);
    },
    getColumnFilterValue: (columnId) => table.getColumn(columnId)?.getFilterValue(),
    getFacetedMinMaxValues: (columnId) =>
      facetsOf(() => table.getColumn(columnId)?.getFacetedMinMaxValues()),
    getFacetedUniqueValues: (columnId) => facetsOf(() => facetedValuesOf(table, columnId)) ?? [],
    setColumnFilter: (columnId, value) => {
      if (table.getColumn(columnId)?.getCanFilter() === false) return;
      table.setColumnFilters((filters) => withFilter(filters, columnId, value));
    },
    get size() {
      return size();
    },
    get withColumnResizing() {
      return columnSizing.isResizable();
    },
    get columnSizing() {
      return table.atoms.columnSizing.get();
    },
    get withRowReorder() {
      return withRowReorder();
    },
    get onRowOrderChange() {
      return onRowOrderChange();
    },
    get withColumnPinning() {
      return pinning.pinsColumns();
    },
    get columnPinning() {
      return table.atoms.columnPinning.get();
    },
    get withRowPinning() {
      return pinning.pinsRows();
    },
    get rowPinning() {
      return table.atoms.rowPinning.get();
    },
    get withRowExpansion() {
      return expansion.expandsRows();
    },
    get withTreeData() {
      return expansion.isTree();
    },
    get expanded() {
      return table.atoms.expanded.get();
    },
    get withPagination() {
      return pages.isPaged();
    },
    getRowCounts: () => rowCountsOf(table, options),
    get pagination() {
      return table.atoms.pagination.get();
    },
    get rowSelection() {
      return table.atoms.rowSelection.get();
    },
    get sorting() {
      return table.atoms.sorting.get();
    },
  };
}
