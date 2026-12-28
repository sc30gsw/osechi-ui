import type {
  Cell,
  Column,
  ColumnHelper,
  Header,
  OnChangeFn,
  Row,
  RowData,
  RowSelectionState,
  SortFn,
  SortingState,
  Table,
  TableOptions,
} from "#/src/internal-table-core.ts";
import type { ComponentProps } from "@solidjs/web";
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

/** The ids of the selected rows, each with the value `true`. */
export type DataGridRowSelection = RowSelectionState;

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
    | "columns"
    | "data"
    | "enableMultiRowSelection"
    | "enableMultiSort"
    | "enableRowSelection"
    | "enableSorting"
    | "enableSortingRemoval"
    | "enableSubRowSelection"
    | "features"
    | "getRowId"
    | "manualSorting"
    | "maxMultiSortColCount"
    | "mergeOptions"
    | "onRowSelectionChange"
    | "onSortingChange"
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
  /** Whether the grid shows the column that selects rows. */
  readonly withRowSelection: boolean;
  /** The ids of the selected rows. Reads of it are tracked. */
  readonly rowSelection: DataGridRowSelection;
  /** The columns that the rows are sorted by. Reads of it are tracked. */
  readonly sorting: DataGridSorting;
};

type DataAttributes = { [Name in `data-${string}`]?: string | number | boolean | undefined };

/** The attributes and the handlers of a row. The grid's own `tabindex`, `data-hover`, `data-row-id`, `data-row-index`, `data-selected` and `data-striped` win over the ones given. */
export type DataGridRowProps = Omit<ComponentProps<"tr">, "children" | "ref"> & DataAttributes;

/** The texts of the grid itself, each in English unless given. */
export type DataGridLabels = {
  /** The name of the box that selects every row. */
  selectAll: string;
  /** The name of the box of a row. */
  selectRow: string;
  /** The header of the column that counts the rows. */
  rowNumber: string;
};

/** What a function given as `emptyState` receives. */
export type DataGridEmptyStatePayload<Data extends RowData> = {
  /** The number of records. */
  rowCount: number;
  table: DataGridTable<Data>;
};
