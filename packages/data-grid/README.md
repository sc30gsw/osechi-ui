# @osechi/data-grid

A data grid for Solid 2.0: `DataGrid` shows your records in a table, and `createDataGrid` gives the rows, columns and cells to one you draw yourself. `src/index.ts` exports every function and type, and each one's doc comment, in `src/<file>.ts` and in your editor, says what it does. This page covers what the doc comments leave out.

## Quickstart

From the repository root, with the Vite+ CLI (`vp`). Without a global `vp`, put `pnpm exec` in front of each command.

```bash
vp install
vp run -r build
```

```tsx
import "@osechi/core/styles.css";
import "@osechi/data-grid/styles.css";
import { createDataGridColumnHelper, DataGrid } from "@osechi/data-grid";

type Part = { id: string; name: string; stock: number };

const column = createDataGridColumnHelper<Part>();
const columns = [
  column.accessor("name", { header: "Name", size: 200 }),
  column.accessor("stock", { header: "In stock", meta: { align: "end" } }),
];

function Parts(props: { parts: Part[] }) {
  return <DataGrid<Part> data={props.parts} columns={columns} striped highlightOnHover />;
}
```

## Components

The package exports each component below with its props type, such as `DataGridProps`. Each member a component carries, such as `DataGrid.Toolbar`, is exported under its own name too, such as `DataGridToolbar`.

- `DataGrid`, with `DataGridProps`, carries `DataGrid.Toolbar`, `DataGrid.GlobalFilter`, `DataGrid.ClearFilters`, `DataGrid.FilterChip`, `DataGrid.NumberFilter`, `DataGrid.SelectFilter`, `DataGrid.TextFilter`, `DataGrid.ToggleFilter`, `DataGrid.Footer`, `DataGrid.RowCount`, `DataGrid.SelectionBar`, `DataGrid.ClearSelection`

## A store of your own

Make the store yourself to give the grid more options, such as `getRowId`, or to read its state elsewhere on the page. `DataGrid` takes it as `store`, in place of `data` and `columns`.

```tsx
const store = createDataGrid({ data: parts, columns, getRowId: (part) => part.id });

<DataGrid<Part> store={store} />;
```

## Sorting

Give a column `enableSorting: true`, and its header becomes a button that sorts the rows by it. Text goes from low to high first, and numbers from high to low. The third press takes the sorting away. Shift with a press, Enter or Space adds a column to the ones already sorted by.

```tsx
const columns = [
  column.accessor("name", { header: "Name", enableSorting: true, sortFn: "textCaseSensitive" }),
  column.accessor("stock", { header: "In stock", enableSorting: true }),
];
```

`sortFn` takes a function that compares two rows, or a name: `alphanumeric`, `alphanumericCaseSensitive`, `text`, `textCaseSensitive`, `datetime` or `basic`. Without it the column picks one by its values.

To hold the sorting in your app, give the store `sorting` and `onSortingChange`. When a server sorts, add `manualSorting`: the headers then change the sorting and leave the rows as you give them. While the records load, the nearest `Loading` shows its fallback.

```tsx
const [sorting, setSorting] = createSignal<DataGridSorting>([{ id: "name", desc: false }]);
const parts = createMemo(() => fetchParts(sorting()));
const store = createDataGrid({
  data: parts,
  columns,
  manualSorting: true,
  onSortingChange: setSorting,
  get sorting() {
    return sorting();
  },
});
```

The icon of a column that is not sorted shows only while the pointer or keyboard focus is on its header. `sortIndicator="always"` shows it all the time, and `sortIndicatorPosition="inline"` puts it beside the label. A header that can sort is a button, so do not put a control in its `header`.

## Filters

Give a column a `filterFn`, or `enableColumnFilter: true`, and the columns of the grid can be filtered. Put the chips of `DataGrid` in its toolbar, or call `setColumnFilter` of the store from a control of your own. `globalFilter` searches every column of texts or numbers for one text, and any other column with `enableGlobalFilter: true`.

```tsx
const columns = [
  column.accessor("name", { header: "Name", filterFn: textFilterFn }),
  column.accessor("stock", { header: "In stock", filterFn: numberFilterFn }),
];
const [search, setSearch] = createSignal("");
const store = createDataGrid({
  data: parts,
  columns,
  get globalFilter() {
    return search();
  },
  onGlobalFilterChange: setSearch,
});

store.setColumnFilter("stock", { operator: "lt", value: 10 });
```

- `textFilterFn` and `numberFilterFn` take an operator and a value. `stringOperators` and `numberOperators` list the operators, and `createOperatorFilterFn` makes a `filterFn` of operators of your own.
- `selectFilterFn` takes a list of values, and passes a row that has one of them.
- `fuzzyFilter` also passes a text with letters left out. `fuzzySort` puts the closest first.
- `filterFn` also takes the name of a filter function of the table, such as `includesString` or `inNumberRange`.

With `withFaceting: true`, `getFacetedUniqueValues` and `getFacetedMinMaxValues` of the store tell the values of a column, for a select or a slider.

## Rows in an order of the user

With `onRowOrderChange` each row has a handle. A drag of it moves the row, with a mouse or a finger. The function receives every record in the new order.

```tsx
const [songs, setSongs] = createSignal(allSongs);
const store = createDataGrid({
  data: songs,
  columns,
  getRowId: (song) => song.id,
  onRowOrderChange: setSongs,
});
```

- Space or Enter on a handle picks the row up, the arrows move it, and Space or Enter drops it. Escape puts it back.
- Alt with Up or Down moves the row that has focus by one place.
- A screen reader hears each step. `labels.rowMoved` gives the sentence in another language.
- No column sorts then, since the order is the user's. A grid with `getSubRows` has no handles.
- On a page the row moves among the rows of that page.

## Files, print and copy

`exportToCsv`, `exportToExcel`, `exportToPrint` and `copyToClipboard` take the table of the store. The rows go out in the order of the sorting, without the boxes and the row numbers.

```tsx
<button onClick={() => exportToCsv(store.table, { fileName: "parts", rows: "selected" })}>
  Save the selected parts
</button>
```

- `rows` is `all`, `filtered`, `selected` or `page`, and `columns` is `visible`, `all` or a list of ids.
- `valueFormatter` writes a value as text. A value goes out as the column reads it, not as its cell shows it.
- `meta: { disableExport: true }` keeps a column out.
- `formatCsv` gives the text without a file.
- A spreadsheet runs a text that starts with `=`, `+`, `-` or `@` as a formula. When other people wrote the text, put `'` before it in `valueFormatter`.

## A toolbar and a bar for the selected rows

Put `DataGrid.Toolbar` in the grid for a row of controls over the header. `DataGrid.GlobalFilter` is a field that searches every column, in a grid with `withGlobalFilter`, and `DataGrid.RowCount` counts the rows. A toolbar with no children holds the search alone.

`DataGrid.SelectionBar` shows how many rows are selected, your own buttons for them and one that clears the selection. It takes the place of the toolbar while rows are selected.

```tsx
<DataGrid store={store}>
  <DataGrid.Toolbar>
    <DataGrid.GlobalFilter placeholder="Find a part" />
    <DataGrid.RowCount />
  </DataGrid.Toolbar>
  <DataGrid.SelectionBar>
    <Button size="compact-xs" onClick={removeSelected}>
      Remove
    </Button>
  </DataGrid.SelectionBar>
</DataGrid>
```

With `floating` the bar is a card under the grid and the toolbar stays. `floatingPosition="viewport"` keeps it at the bottom of the window. `DataGrid.ClearSelection` is the button alone, for a place of your own in the grid. Any other child stands under the rows. Put the toolbar and the bar right in the grid, in a `Show` or `For`, or in a component of your own that returns them. `labels` holds every text.

## Headers, columns and rows that stay in view

Give `DataGrid` a `height` and `stickyHeader`, and the header stays while the rows scroll. `columnPinning` keeps columns at a side, and `rowPinning` keeps rows over or under the others.

```tsx
const store = createDataGrid({
  data: parts,
  columns,
  getRowId: (part) => part.id,
  columnPinning: { start: ["name"], end: ["stock"] },
  rowPinning: { top: ["part-1"], bottom: [] },
});

<DataGrid<Part> store={store} height={320} stickyHeader />;
```

- With `withColumnPinning` or `withRowPinning` alone the grid holds what is pinned. `column.pin("start")` and `row.pin("top")` change it, and `false` takes it back.
- The boxes and the row numbers stand before the pinned columns.
- Give each pinned column a `size`, since the next one stands where its width ends.
- A pinned row shows on every page, unless `keepPinnedRows` is `false`. It has no row number.

## Rows that open, and trees

With `withRowExpansion` each row has a button that opens it, and `renderExpandedRow` gives what an open row shows under itself.

```tsx
const store = createDataGrid({ data: parts, columns, withRowExpansion: true });

<DataGrid<Part> store={store} renderExpandedRow={(open) => <p>{open.row.original.note}</p>} />;
```

`getSubRows` makes the grid a tree. The button then stands in the first column, before its text.

```tsx
const store = createDataGrid({
  data: folders,
  columns,
  getRowId: (folder) => folder.path,
  getSubRows: (folder) => folder.children,
});
```

- Enter on a row that has focus opens and closes it, and so does a click with `expandOnRowClick`.
- `getRowCanExpand` says which rows can open.
- `expanded` and `onExpandedChange` hold the open rows in the app. `expanded: true` opens every row.
- The rows under an open row count for the page. With `paginateExpandedRows: false` they stay on the page of the row over them.
- Give `getRowId` too when records can move, or another row is open after the move.
- Read `open.row` where you show it, as above. A change of the record then keeps the panel and the focus in it.
- A tree shows no panel: it leaves `renderExpandedRow` out.

## A footer for the pages

`DataGrid.Footer` stands under the rows. It tells which rows are on show, lets the user choose how many a page holds, and goes to the other pages.

```tsx
const store = createDataGrid({ data: parts, columns, pageSize: 10 });

<DataGrid store={store}>
  <DataGrid.Footer pageSizeOptions={[10, 25, 50]} />
</DataGrid>;
```

- `pagination="arrows"` shows the number of the page between arrows, and `"none"` leaves the pages out.
- `statusFormat="long"` also tells how many rows are selected.
- While all rows fit on one page it shows their number, and the page size when a smaller one would split them. `hideWithOnePage={false}` keeps the pages.
- A server that gives neither `rowCount` nor `pageCount` gets arrows. There is a next page while the one on show is full.
- `selectProps` and `paginationProps` reach the Select and the Pagination. Children take the place of all of it.

## Chips that filter the columns

A chip in the toolbar names a column, tells what it is filtered by and clears that. A press on it opens what edits the filter.

```tsx
const columns = [
  column.accessor("name", { header: "Name", filterFn: textFilterFn }),
  column.accessor("place", { header: "Place", filterFn: selectFilterFn }),
  column.accessor("sold", { header: "Sold", filterFn: "equals" }),
];
const store = createDataGrid({ data: parts, columns, withFaceting: true });

<DataGrid store={store}>
  <DataGrid.Toolbar>
    <DataGrid.TextFilter column="name" />
    <DataGrid.SelectFilter column="place" searchable />
    <DataGrid.ToggleFilter column="sold" />
    <DataGrid.ClearFilters />
  </DataGrid.Toolbar>
</DataGrid>;
```

- `DataGrid.TextFilter` takes `operators`, `stringOperators` unless given. An `icon` of an operator stands in the place of its label.
- `DataGrid.NumberFilter` is for a column with `filterFn: numberFilterFn`. Its `operators` are `numberOperators` unless given, `formatValue` writes the number on the chip, and with `withFaceting` the empty field shows the range of the column.
- `DataGrid.SelectFilter` offers the values of the column, which needs `withFaceting`, or those in `data`. With `multiple={false}` a press chooses one option and closes the list.
- `DataGrid.ToggleFilter` filters by its `value` while it is pressed.
- `DataGrid.FilterChip` is the chip alone. Its children edit the filter, and `value` and `onClear` are yours.
- `createDataGridColumnFilter(() => "place")` reads and changes the filter of one column, in a component inside the grid.

## Rows by keyboard

Tab enters the rows at one of them: the row that had focus last, or the first. A key works while a row itself has focus, not a control in it.

| Key       | What it does                                                |
| --------- | ----------------------------------------------------------- |
| Up, Down  | Focuses the row before or after                             |
| Home, End | Focuses the first or the last row                           |
| Enter     | Calls `onRowClick`, and opens or closes a row that can open |
| Escape    | Takes focus away from the row                               |

Give a row more keys through `getRowProps`. Its `onKeyDown` runs before the grid's own, which do nothing after `preventDefault()`. It also hears the keys pressed in a control of the row, so ask which one has focus.

```tsx
<DataGrid<Part>
  store={store}
  getRowProps={(row) => ({
    onKeyDown: (event) => {
      if (event.key === "Delete" && event.target === event.currentTarget) remove(row.id);
    },
  })}
/>
```

## A cell of your own

Give a column a `cell` template to draw its cells. Take the whole context and read it inside the JSX. The template then runs once, and an input in the cell keeps its element and its focus while its record changes. A template that destructures `row` runs again for each change of the record.

```tsx
column.accessor("name", { cell: (cell) => <input value={cell.row.original.name} /> });
```

## A table you draw yourself

```tsx
import { createDataGrid, createDataGridColumnHelper } from "@osechi/data-grid";
import { createSignal, For } from "solid-js";

type Part = { id: string; name: string; stock: number };

const column = createDataGridColumnHelper<Part>();
const columns = [column.accessor("name", { header: "Name" }), column.accessor("stock", {})];

function Parts() {
  const [parts, setParts] = createSignal<Part[]>([{ id: "1", name: "Bolt", stock: 4 }]);
  const { table } = createDataGrid({ data: parts, columns, getRowId: (part) => part.id });
  return (
    <For each={table.getRowModel().rows} keyed={(row) => row.id}>
      {(row) => (
        <p>
          {row().getValue<string>("name")}: {row().getValue<number>("stock")}
        </p>
      )}
    </For>
  );
}
```

## Records

Key each list you draw by `row.id`, `cell.column.id` or `header.id`, as above. Then a change of one record writes to its cells and keeps every element.

`row.original` is the record you gave. For records of a store it is a plain copy, so write through the store's own setter.

## Options

The options may be getters, and the table follows what they read.

`tableOptions.state` takes over each part of the state that it holds. Leave a part out to give it back to the table.

The table holds which rows are selected, which columns are hidden or pinned, how wide each column is, which columns sort the rows, and which page is shown. It does not yet filter or group the records: `table.getRowModel()` has every record, or those of the page, in the order given or sorted.
