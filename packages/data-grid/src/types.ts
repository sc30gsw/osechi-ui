import type {
  Cell,
  Column,
  ColumnFiltersState,
  ColumnHelper,
  FilterFn,
  ColumnPinningState,
  ColumnResizeDirection,
  ColumnResizeMode,
  ColumnSizingState,
  ExpandedState,
  Header,
  OnChangeFn,
  Row,
  RowData,
  RowPinningState,
  PaginationState,
  RowSelectionState,
  SortFn,
  SortingState,
  Table,
  TableFeatures,
  TableOptions,
} from "#/src/internal-table-core.ts";
import type { ReorderMessage } from "@osechi/core/authoring";
import type { ComponentProps, JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";
import type { dataGridFeatures } from "#/src/internal-features.ts";

/** The features that every table of a data grid has. */
export type DataGridFeatures = typeof dataGridFeatures;

/** What a column definition holds under `meta`. */
export type DataGridColumnMeta = {
  /** The name of the column where its `header` is not text. */
  label?: string;
  /** The side that the header and the cells of the column stand on. Default: `start`. */
  align?: DataGridAlign;
  /** Leaves the column out of every export. */
  disableExport?: boolean;
};

export type DataGridAlign = "start" | "center" | "end";

/** The size of the rows and of the text in a data grid. */
export type DataGridSize = "xs" | "sm" | "md" | "lg" | "xl";

/** A column of a data grid, as an app writes it. */
export type DataGridColumnDef<Data extends RowData> = Parameters<
  DataGridColumnHelper<Data>["columns"]
>[0][number];

export type DataGridColumnHelper<Data extends RowData> = ColumnHelper<DataGridFeatures, Data>;

export type DataGridRow<Data extends RowData> = Row<DataGridFeatures, Data>;

export type DataGridCell<Data extends RowData, Value = unknown> = Cell<
  DataGridFeatures,
  Data,
  Value
>;

export type DataGridColumn<Data extends RowData, Value = unknown> = Column<
  DataGridFeatures,
  Data,
  Value
>;

export type DataGridHeader<Data extends RowData, Value = unknown> = Header<
  DataGridFeatures,
  Data,
  Value
>;

/** The columns that the rows are sorted by, the first one first. */
export type DataGridSorting = SortingState;

/** The filters of the columns, each with the id of its column. */
export type DataGridColumnFilters = ColumnFiltersState;

/** Says whether a row passes the filter of a column. */
export type DataGridFilterFn<Data extends RowData> = FilterFn<DataGridFeatures, Data>;

/** A way to compare the values of a column with the value of its filter. */
export type FilterOperator = {
  /** What a control calls the operator. */
  label: string;
  /** Draws an icon for the operator, which keeps its `label` as its name. */
  icon?: () => JSX.Element;
  /** The id of the operator, which the filter of the column holds as `operator`. */
  value: string;
  /** Says whether a row passes. */
  filterFn: NonNullable<TableFeatures["filterFns"]>[string];
  /** Whether the operator needs no value, such as `isEmpty`. */
  valueless?: boolean;
};

/** The filter of a column whose `filterFn` is made by `createOperatorFilterFn`. */
export type OperatorFilterValue = { operator: string; value?: unknown };

/** The filter of one column, from `createDataGridColumnFilter`. Reads of its values are tracked. */
export type DataGridColumnFilter<Value = unknown> = {
  /** The column that is filtered. */
  readonly column: DataGridColumn<RowData>;
  /** The name of the column: its `meta.label`, its `header` when that is a text, or its id. */
  readonly label: string;
  /** What the column is filtered by, `undefined` without a filter. */
  readonly value: Value | undefined;
  /** Whether the column has a filter. */
  readonly active: boolean;
  /** Filters by the column. `undefined`, `null` and `""` take its filter away. */
  readonly setValue: (value: Value | undefined) => void;
  /** Takes the filter away. */
  readonly clear: () => void;
  /** The values of the column in the rows that the other filters leave. It needs `withFaceting`. */
  readonly getFacetedUniqueValues: () => DataGridFacetedValue[];
  /** The least and the greatest number of the column in those rows. It needs `withFaceting`. */
  readonly getFacetedMinMaxValues: () => [number, number] | undefined;
};

/** A value that a column holds, for a control that offers the values to filter by. */
export type DataGridFacetedValue = { readonly value: string; readonly label: string };

/** The page on show, from 0, and the most rows of a page. */
export type DataGridPagination = PaginationState;

/** The widths of the columns that the user or the app changed, keyed by column id. */
export type DataGridColumnSizing = ColumnSizingState;

/** When a drag on a column edge changes its width: on release or while dragging. */
export type DataGridColumnResizeMode = ColumnResizeMode;

/** The direction in which dragging a column edge grows the column. */
export type DataGridColumnResizeDirection = ColumnResizeDirection;

/** The ids of the columns that stay in view at each side, from the start of the line to its end. */
export type DataGridColumnPinning = ColumnPinningState;

/** The ids of the rows that stay in view over and under the others. */
export type DataGridRowPinning = RowPinningState;

/** The ids of the open rows, each with the value `true`, or `true` for every row. */
export type DataGridExpanded = ExpandedState;

/** The ids of the selected rows, each with the value `true`. */
export type DataGridRowSelection = RowSelectionState;

/** The numbers of rows. */
export type DataGridRowCounts = {
  /** The rows on every page together, with the rows inside other rows. With `manualPagination` it is `rowCount`, or `null` without one. */
  total: number | null;
  /** The rows that a filter leaves, the same as `total` without one. */
  filtered: number | null;
  /** The selected rows. */
  selected: number;
  /** The records given as `data`. */
  loaded: number;
};

/** Compares two rows for a column. */
export type DataGridSortFn<Data extends RowData> = SortFn<DataGridFeatures, Data>;

/** The table under a data grid. Its options follow the grid's, so it has no `setOptions`. */
export type DataGridTable<Data extends RowData> = Omit<Table<DataGridFeatures, Data>, "setOptions">;

/**
 * More options of the table. Give a member as a getter when it changes. Only
 * `initialState` and the `debug` options are read once.
 */
export type DataGridTableOptions<Data extends RowData> = Partial<
  Omit<
    TableOptions<DataGridFeatures, Data>,
    | "atoms"
    | "autoResetPageIndex"
    | "columnResizeDirection"
    | "columnResizeMode"
    | "columns"
    | "data"
    | "enableColumnFilters"
    | "enableFilters"
    | "enableGlobalFilter"
    | "enableColumnPinning"
    | "enableColumnResizing"
    | "enableMultiRowSelection"
    | "enableMultiSort"
    | "enableRowPinning"
    | "enableRowSelection"
    | "enableSorting"
    | "enableSortingRemoval"
    | "enableSubRowSelection"
    | "features"
    | "filterFromLeafRows"
    | "getRowCanExpand"
    | "getRowId"
    | "globalFilterFn"
    | "manualFiltering"
    | "keepPinnedRows"
    | "manualExpanding"
    | "manualPagination"
    | "manualSorting"
    | "maxLeafRowFilterDepth"
    | "maxMultiSortColCount"
    | "mergeOptions"
    | "onColumnFiltersChange"
    | "onGlobalFilterChange"
    | "onColumnPinningChange"
    | "onColumnSizingChange"
    | "onExpandedChange"
    | "onPaginationChange"
    | "onRowPinningChange"
    | "onRowSelectionChange"
    | "onSortingChange"
    | "pageCount"
    | "paginateExpandedRows"
    | "rowCount"
    | "sortDescFirst"
  >
>;

export type DataGridOptions<Data extends RowData> = {
  /** The records to show: an array, a Solid store, or an accessor of either. */
  data: readonly Data[] | Accessor<readonly Data[]>;
  /** The columns, or an accessor of them. */
  columns: readonly DataGridColumnDef<Data>[] | Accessor<readonly DataGridColumnDef<Data>[]>;
  /** Gives a record the id its row keeps while records move. Default: its index, after its parent's id. */
  getRowId?: ((record: Data, index: number, parent?: DataGridRow<Data>) => string) | undefined;
  /** Gives the records under a record, which makes the grid a tree: the first column holds a button that shows and hides them. */
  getSubRows?: ((record: Data, index: number) => readonly Data[] | undefined) | undefined;
  /** Lets rows open, to show what the `renderExpandedRow` of `DataGrid` gives, or the rows under them. Default: `true` when `getSubRows`, `expanded` or `onExpandedChange` is given. */
  withRowExpansion?: boolean | undefined;
  /** The ids of the open rows, or `true` for all, when the app holds them. */
  expanded?: DataGridExpanded | undefined;
  /** Receives each change of the open rows, as a new value or as a function of the old one. Give `expanded` too, or a change is lost. */
  onExpandedChange?: OnChangeFn<DataGridExpanded> | undefined;
  /** Which rows can open. Default: those with rows under them in a tree, every row otherwise. */
  getRowCanExpand?: ((row: DataGridRow<Data>) => boolean) | undefined;
  /** Counts the rows under an open row as rows of the page, unless `false`, which keeps them on the page of the row over them. */
  paginateExpandedRows?: boolean | undefined;
  /** Leaves it to the app to give the rows under an open row. */
  manualExpanding?: boolean | undefined;
  /** Lets the user resize columns by dragging their edges. Default: `true` when `columnSizing`, `onColumnSizingChange` or `columnResizeMode` is given. */
  withColumnResizing?: boolean | undefined;
  /** When a drag changes the column width: `onEnd` draws a guide and commits on release, `onChange` resizes as you drag. Default: `onEnd`. */
  columnResizeMode?: DataGridColumnResizeMode | undefined;
  /** The direction in which dragging a column edge grows the column. Default: the nearest `DirectionProvider` direction. */
  columnResizeDirection?: DataGridColumnResizeDirection | undefined;
  /** The widths of the columns, when the app holds them. */
  columnSizing?: DataGridColumnSizing | undefined;
  /** Receives each change of the column widths, as a new value or as a function of the old one. Give `columnSizing` too, or a drag changes nothing. */
  onColumnSizingChange?: OnChangeFn<DataGridColumnSizing> | undefined;
  /** Lets columns stay in view at a side while the others scroll. The boxes and the row numbers then stay at the start. Default: `true` when `columnPinning` or `onColumnPinningChange` is given. */
  withColumnPinning?: boolean | undefined;
  /** The ids of the columns that stay in view, when the app holds them. */
  columnPinning?: DataGridColumnPinning | undefined;
  /** Receives each change of the pinned columns, as a new value or as a function of the old one. Give `columnPinning` too, or a change is lost. */
  onColumnPinningChange?: OnChangeFn<DataGridColumnPinning> | undefined;
  /** Lets rows stay in view over or under the others. Default: `true` when `rowPinning`, `onRowPinningChange` or `enableRowPinning` is given. */
  withRowPinning?: boolean | undefined;
  /** The ids of the rows that stay in view, when the app holds them. Give `getRowId` too, or the ids are places and not records. */
  rowPinning?: DataGridRowPinning | undefined;
  /** Receives each change of the pinned rows, as a new value or as a function of the old one. Give `rowPinning` too, or a change is lost. */
  onRowPinningChange?: OnChangeFn<DataGridRowPinning> | undefined;
  /** Which rows can be pinned: every row unless `false`, or those that the function says. */
  enableRowPinning?: boolean | ((row: DataGridRow<Data>) => boolean) | undefined;
  /** Keeps a pinned row in view on every page, unless `false`. */
  keepPinnedRows?: boolean | undefined;
  /** Turns sorting off with `false`. A column sorts the rows only when it, or `tableOptions.defaultColumn`, has `enableSorting: true`. */
  withSorting?: boolean | undefined;
  /** The columns to sort by, when the app holds them. */
  sorting?: DataGridSorting | undefined;
  /** Receives each change of the sorting, as a new value or as a function of the old one. Give `sorting` too, or a press on a header changes nothing. */
  onSortingChange?: OnChangeFn<DataGridSorting> | undefined;
  /** Leaves the order of the rows to the app, such as one that sorts on a server. */
  manualSorting?: boolean | undefined;
  /** Lets a third press on a header take the sorting away, on unless `false`. */
  enableSortingRemoval?: boolean | undefined;
  /** Sorts from high to low at the first press. Default: only a column whose values are not text. The `sortDescFirst` of a column wins over it. */
  sortDescFirst?: boolean | undefined;
  /** Lets a press with Shift add a column to the sorting, on unless `false`. */
  enableMultiSort?: boolean | undefined;
  /** The most columns to sort by at once. */
  maxMultiSortColCount?: number | undefined;
  /** Filters the rows by columns. Default: `true` with `manualFiltering`, or when a column has a `filterFn` or `enableColumnFilter: true`. Then every column with values can be filtered, unless it has `enableColumnFilter: false`. */
  withFiltering?: boolean | undefined;
  /** The filters of the columns, when the app holds them. */
  columnFilters?: DataGridColumnFilters | undefined;
  /** Receives each change of the filters, as a new value or as a function of the old one. Give `columnFilters` too, or a filter changes nothing. */
  onColumnFiltersChange?: OnChangeFn<DataGridColumnFilters> | undefined;
  /** Filters the rows by one value that any column of texts or numbers can match, and any other with `enableGlobalFilter: true`. Default: `true` when `globalFilter` or `onGlobalFilterChange` is given. */
  withGlobalFilter?: boolean | undefined;
  /** The value to search for, when the app holds it. */
  globalFilter?: unknown;
  /** Receives each change of the search, as a new value or as a function of the old one. Give `globalFilter` too, or a search changes nothing. */
  onGlobalFilterChange?: TableOptions<DataGridFeatures, Data>["onGlobalFilterChange"] | undefined;
  /** How the search matches a value: a function, such as `fuzzyFilter`, or the name of a built-in one. Default: the value contains the text, in any case. */
  globalFilterFn?: TableOptions<DataGridFeatures, Data>["globalFilterFn"] | undefined;
  /** Leaves the filtering to the app, such as one that filters on a server. */
  manualFiltering?: boolean | undefined;
  /** Keeps a row when a row inside it passes, and not only by its own values. */
  filterFromLeafRows?: boolean | undefined;
  /** How deep the filters look into rows inside rows, 100 levels unless given. */
  maxLeafRowFilterDepth?: number | undefined;
  /** Lets `getFacetedUniqueValues` and `getFacetedMinMaxValues` of the store tell the values of a column. */
  withFaceting?: boolean | undefined;
  /** The page and its size, when the app holds them. This, `onPaginationChange`, `pageSize`, `pageCount`, `rowCount` or `manualPagination` shows the rows in pages. */
  pagination?: DataGridPagination | undefined;
  /** Receives each change of the page or its size, as a new value or as a function of the old one. Give `pagination` too, or the page stays. */
  onPaginationChange?: OnChangeFn<DataGridPagination> | undefined;
  /** The most rows of a page while the app does not hold `pagination`, 10 unless given. A later change keeps the first row of the page in view, and goes only to `onPaginationChange` when that is given. */
  pageSize?: number | undefined;
  /** Leaves the cutting into pages to the app, such as one that loads each page from a server. Give `getRowId` too, or a selection stays on the places of the rows and not on their records. */
  manualPagination?: boolean | undefined;
  /** The number of rows on every page together. Give it with `manualPagination` only, since the grid counts the rows that it has. */
  rowCount?: number | undefined;
  /** The number of pages, in place of `rowCount`, with `manualPagination` only. Without either, or with `-1`, there can always be one more. */
  pageCount?: number | undefined;
  /** Goes back to the first page when the records, the filters or the sorting change. It is `true` unless given, and `false` with `manualPagination`. */
  autoResetPageIndex?: boolean | undefined;
  /** Shows a column of boxes that select the rows. Default: `true` when `rowSelection` or `onRowSelectionChange` is given. */
  withRowSelection?: boolean | undefined;
  /** The ids of the selected rows, when the app holds them. */
  rowSelection?: DataGridRowSelection | undefined;
  /** Receives each change of the selected rows, as a new value or as a function of the old one. Give `rowSelection` too, or a press on a box changes nothing. */
  onRowSelectionChange?: OnChangeFn<DataGridRowSelection> | undefined;
  /** Which rows the user can select: every row unless `false`, or those that the function says. */
  enableRowSelection?: boolean | ((row: DataGridRow<Data>) => boolean) | undefined;
  /** With `false` one row at most is selected, and the boxes are radios. A function says which rows can be selected beside others. */
  enableMultiRowSelection?: boolean | ((row: DataGridRow<Data>) => boolean) | undefined;
  /** Selects the children of a row with it, unless `false`. A function decides for each row. */
  enableSubRowSelection?: boolean | ((row: DataGridRow<Data>) => boolean) | undefined;
  /** Receives every record in the new order when the user moves a row, by its handle or with Alt and an arrow key. Give `data` in that order, or the row goes back. Give `getRowId` too, or a selection stays on the places of the rows and not on their records. */
  onRowOrderChange?: ((records: Data[]) => void) | undefined;
  /** Shows a column of handles that move the rows, and turns sorting off. Default: `true` when `onRowOrderChange` is given. It stays off in a tree, which `getSubRows` makes. */
  withRowReorder?: boolean | undefined;
  /** Shows a column that counts the rows, from 1. */
  withRowNumbers?: boolean | undefined;
  /** More options of the table, such as `initialState` and `getSubRows`. */
  tableOptions?: DataGridTableOptions<Data>;
  /** The size of the rows and of the text in `DataGrid`. Default: `sm`. */
  size?: DataGridSize | undefined;
};

export type DataGridStore<Data extends RowData> = {
  /** The table: its rows, columns, state and the functions that change it. */
  readonly table: DataGridTable<Data>;
  readonly size: DataGridSize;
  /** Whether the columns can be filtered. */
  readonly withFiltering: boolean;
  /** Whether the rows can be searched. */
  readonly withGlobalFilter: boolean;
  /** Whether the store tells the values of a column. */
  readonly withFaceting: boolean;
  /** The filters of the columns. Reads of it are tracked. */
  readonly columnFilters: DataGridColumnFilters;
  /** The value to search for. Reads of it are tracked. */
  readonly globalFilter: unknown;
  /** The value that a column is filtered by. Reads of it are tracked. */
  readonly getColumnFilterValue: (columnId: string) => unknown;
  /** The least and the greatest number of a column in the rows that the other filters leave. It needs `withFaceting`. Reads of it are tracked. */
  readonly getFacetedMinMaxValues: (columnId: string) => [number, number] | undefined;
  /** The values of a column in the rows that the other filters leave, sorted, each once. A list counts as its items. It needs `withFaceting`. Reads of it are tracked. */
  readonly getFacetedUniqueValues: (columnId: string) => DataGridFacetedValue[];
  /** Filters by a column. `undefined`, `null` and `""` take its filter away. */
  readonly setColumnFilter: (columnId: string, value: unknown) => void;
  /** Whether column resizing is enabled. */
  readonly withColumnResizing: boolean;
  /** The column widths that differ from the column definitions. Reads of it are tracked. */
  readonly columnSizing: DataGridColumnSizing;
  /** Whether the user can put the rows in another order. */
  readonly withRowReorder: boolean;
  /** Receives every record in the new order when the user moves a row. */
  readonly onRowOrderChange: ((records: Data[]) => void) | undefined;
  /** Whether columns can be pinned. */
  readonly withColumnPinning: boolean;
  /** The ids of the pinned columns, with the ones of the boxes and the row numbers. Reads of it are tracked. */
  readonly columnPinning: DataGridColumnPinning;
  /** Whether rows can be pinned. */
  readonly withRowPinning: boolean;
  /** The ids of the pinned rows. Reads of it are tracked. */
  readonly rowPinning: DataGridRowPinning;
  /** Whether rows can open. */
  readonly withRowExpansion: boolean;
  /** Whether the records are a tree. */
  readonly withTreeData: boolean;
  /** The ids of the open rows, or `true` for all. Reads of it are tracked. */
  readonly expanded: DataGridExpanded;
  /** Whether the rows are shown in pages. */
  readonly withPagination: boolean;
  /** The page on show and its size. Reads of it are tracked. */
  readonly pagination: DataGridPagination;
  /** Counts the rows. Reads of it are tracked. */
  readonly getRowCounts: () => DataGridRowCounts;
  /** The ids of the selected rows. Reads of it are tracked. */
  readonly rowSelection: DataGridRowSelection;
  /** The columns that the rows are sorted by. Reads of it are tracked. */
  readonly sorting: DataGridSorting;
};

export type DataAttributes = { [Name in `data-${string}`]?: string | number | boolean | undefined };

/** The attributes and the handlers of a row. The grid's own `tabindex`, `data-hover`, `data-row-id`, `data-row-index`, `data-selected`, `data-striped`, `data-expanded`, `data-depth`, `data-expands-on-press` and `data-takes-press` win over the ones given. */
export type DataGridRowProps = Omit<ComponentProps<"tr">, "children" | "ref"> & DataAttributes;

/** The texts of the grid itself. */
export type DataGridLabels = {
  /** The name of the box that selects every row of the page, `Select all rows` unless given. */
  selectAll: string;
  /** The name of the box of a row, `Select row` unless given. */
  selectRow: string;
  /** The name of the handle that moves a row, `Drag to reorder` unless given. */
  dragToReorder: string;
  /** What a screen reader says as a row is picked up, moves, is dropped or goes back. It is in English unless given. */
  rowMoved: (message: ReorderMessage) => string;
  /** The name of the button that opens a row, `Expand row` unless given. */
  expandRow: string;
  /** The name of the button that closes a row, `Collapse row` unless given. */
  collapseRow: string;
  /** The header of the column that counts the rows, `#` unless given. */
  rowNumber: string;
  /** The text of the empty search field and its name, `Search...` unless given. */
  globalFilterPlaceholder: string;
  /** The number of selected rows, `{count} selected` unless given. */
  selectionBarSelected: string;
  /** The name of what selects no row any more, `Clear selection` unless given. */
  selectionBarClear: string;
  /** The text of `DataGrid.ClearFilters`, `Clear filters` unless given. */
  clearFilters: string;
  /** The name of the button that clears a chip, `Clear filter` unless given. */
  clearFilter: string;
  /** The name of the button that clears the filter of a column, `Clear {column} filter` unless given. */
  clearColumnFilter: string;
  /** The text of an empty value field of a filter and its name, `Value` unless given. */
  filterValuePlaceholder: string;
  /** The name of the list of operators, `Operator` unless given. */
  filterOperator: string;
  /** The text of the empty search field of `DataGrid.SelectFilter` and its name, `Search` unless given. */
  filterSearchPlaceholder: string;
  /** What `DataGrid.SelectFilter` says with no option to show, `Nothing found` unless given. */
  filterNothingFound: string;
  /** What a chip says in place of many chosen options, `{count} selected` unless given. */
  filterSelectedCount: string;
  /** An option of the page size, `{count} / page` unless given. */
  pageSize: string;
  /** The name of the page size field, `Rows per page` unless given. */
  pageSizeLabel: string;
  /** The rows on show, `{from}–{to} of {total}` unless given. */
  footerRange: string;
  /** The rows on show with `statusFormat="long"`, `Showing {from}–{to} of {total}` unless given. */
  footerRangeLong: string;
  /** The number of rows in the footer while one page holds them all, `{count} rows` unless given. */
  footerRows: string;
  /** The same for one row, `{count} row` unless given. */
  footerRowsOne: string;
  /** The number of selected rows with `statusFormat="long"`, `{count} selected` unless given. */
  footerSelected: string;
  /** The page on show, `Page {page} of {total}` unless given. */
  footerPage: string;
  /** The page on show while the number of pages is not known, `Page {page}` unless given. */
  footerPageUnknownTotal: string;
  /** The name of the button to the page before, `Previous page` unless given. */
  paginationPrevious: string;
  /** The name of the button to the next page, `Next page` unless given. */
  paginationNext: string;
  /** The number of rows, `{count} rows` unless given. */
  rowCount: string;
  /** The number of rows when it is one, `{count} row` unless given. */
  rowCountOne: string;
  /** The number of rows while filters leave some out, `{filtered} of {count} rows` unless given. */
  rowCountFiltered: string;
};

/** What a function given as `renderExpandedRow` receives. */
export type DataGridExpandedRowPayload<Data extends RowData> = { readonly row: DataGridRow<Data> };

/** What a function given as `emptyState` receives. */
export type DataGridEmptyStatePayload<Data extends RowData> = {
  /** The number of records, or `rowCount` when it is given. */
  rowCount: number;
  /** The number of rows that the filters leave. */
  filteredRowCount: number;
  /** Whether a filter or a search is on. */
  isFiltered: boolean;
  table: DataGridTable<Data>;
};

/**
 * Which rows go out: `all` of them, those that the filters leave (`filtered`), the `selected` ones,
 * or those of the `page` on show. They keep the order of the sorting.
 */
export type ExportRowScope = "all" | "filtered" | "selected" | "page";

/**
 * Which columns go out: the `visible` ones, `all` of them, or those with the given ids in the given
 * order. The boxes, the row numbers and a column with `meta.disableExport` stay out.
 */
export type ExportColumnScope = "visible" | "all" | readonly string[];

/** What every export of a data grid takes. */
export type ExportOptions = {
  /** The rows that go out. Default `all`. */
  rows?: ExportRowScope | undefined;
  /** The columns that go out. Default `visible`. */
  columns?: ExportColumnScope | undefined;
  /** The text of a value, in place of `String(value)`. */
  valueFormatter?: ((value: unknown, columnId: string) => string) | undefined;
};
