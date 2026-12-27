import type {
  Cell,
  Column,
  ColumnHelper,
  Row,
  RowData,
  Table,
  TableOptions,
} from "#/src/internal-table-core.ts";
import type { Accessor } from "solid-js";
import type { createDataGridFeatures } from "#/src/internal-features.ts";

/** The features that every table of a data grid has. */
export type DataGridFeatures = ReturnType<typeof createDataGridFeatures>;

/** What a column definition holds under `meta`. */
export type DataGridColumnMeta = {
  /** The name of the column where its `header` is not text. */
  label?: string;
};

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

/** The table under a data grid. Its options follow the grid's, so it has no `setOptions`. */
export type DataGridTable<Data extends RowData> = Omit<Table<DataGridFeatures, Data>, "setOptions">;

/**
 * Options passed to the table as they are. Give a member as a getter when it changes. Only
 * `initialState` and the `debug` options are read once.
 */
export type DataGridTableOptions<Data extends RowData> = Partial<
  Omit<
    TableOptions<DataGridFeatures, Data>,
    "atoms" | "columns" | "data" | "features" | "getRowId" | "mergeOptions"
  >
>;

export type DataGridOptions<Data extends RowData> = {
  /** The records to show: an array, a Solid store, or an accessor of either. */
  data: readonly Data[] | Accessor<readonly Data[]>;
  /** The columns, or an accessor of them. */
  columns: readonly DataGridColumnDef<Data>[] | Accessor<readonly DataGridColumnDef<Data>[]>;
  /** Gives a record the id its row keeps while records move. Default: its index, after its parent's id. */
  getRowId?: ((record: Data, index: number, parent?: DataGridRow<Data>) => string) | undefined;
  /** More options of the table, such as `initialState` and `getSubRows`. */
  tableOptions?: DataGridTableOptions<Data>;
};

export type DataGridStore<Data extends RowData> = {
  /** The table: its rows, columns, state and the functions that change it. */
  readonly table: DataGridTable<Data>;
};
