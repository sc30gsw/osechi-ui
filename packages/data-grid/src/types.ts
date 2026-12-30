import type {
  Cell,
  Column,
  ColumnHelper,
  Header,
  OnChangeFn,
  Row,
  RowData,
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
    | "enableMultiSort"
    | "enableSorting"
    | "enableSortingRemoval"
    | "features"
    | "getRowId"
    | "manualSorting"
    | "maxMultiSortColCount"
    | "mergeOptions"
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
  /** More options of the table, such as `initialState` and `getSubRows`. */
  tableOptions?: DataGridTableOptions<Data>;
  /** The size of the rows and of the text in `DataGrid`. Default: `sm`. */
  size?: DataGridSize | undefined;
};

export type DataGridStore<Data extends RowData> = {
  /** The table: its rows, columns, state and the functions that change it. */
  readonly table: DataGridTable<Data>;
  readonly size: DataGridSize;
  /** The columns that the rows are sorted by. Reads of it are tracked. */
  readonly sorting: DataGridSorting;
};

type DataAttributes = { [Name in `data-${string}`]?: string | number | boolean | undefined };

/** The attributes and the handlers of a row. The grid's own `tabindex`, `data-hover`, `data-row-id`, `data-row-index` and `data-striped` win over the ones given. */
export type DataGridRowProps = Omit<ComponentProps<"tr">, "children" | "ref"> & DataAttributes;

/** What a function given as `emptyState` receives. */
export type DataGridEmptyStatePayload<Data extends RowData> = {
  /** The number of records. */
  rowCount: number;
  table: DataGridTable<Data>;
};
