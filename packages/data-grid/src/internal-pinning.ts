import { createMemo, merge } from "solid-js";
import { type HeaderInPlace, headersInPlace } from "#/src/internal-header.ts";
import {
  type RowData,
  type Table,
  type TableOptions,
  table_getBottomRows,
  table_getTopRows,
} from "#/src/internal-table-core.ts";
import { countShown } from "#/src/internal-expansion.ts";
import { utilityOf, widthOf, widthOfAll } from "#/src/internal-utility-columns.ts";
import type {
  DataGridColumnPinning,
  DataGridFeatures,
  DataGridHeader,
  DataGridOptions,
  DataGridRow,
  DataGridStore,
  DataGridTable,
} from "#/src/types.ts";

type Pinning<Data extends RowData> = {
  readonly pinsColumns: () => boolean;
  readonly pinsRows: () => boolean;
  readonly options: Partial<TableOptions<DataGridFeatures, Data>>;
};

type ColumnPin = {
  readonly side: "start" | "end";
  readonly offset: string;
  readonly isEdge: boolean;
  readonly width?: string;
};

export type ColumnPins = ReadonlyMap<string, ColumnPin>;

type HeaderRow<Data extends RowData> = {
  readonly id: string;
  readonly headers: readonly HeaderInPlace<Data>[];
};

export type RowSections<Data extends RowData> = {
  readonly top: readonly DataGridRow<Data>[];
  readonly center: readonly DataGridRow<Data>[];
  readonly bottom: readonly DataGridRow<Data>[];
};

const isOwn = (id: string) => utilityOf({ id }) === undefined;

function withUtilitiesFirst(
  pinning: DataGridColumnPinning,
  utilities: readonly string[],
): DataGridColumnPinning {
  return {
    start: utilities.concat(pinning.start.filter(isOwn)),
    end: pinning.end.filter(isOwn),
  };
}

export function createPinning<Data extends RowData>(
  options: DataGridOptions<Data>,
  held: {
    readonly utilities: () => readonly string[];
    readonly columnPinning: () => DataGridColumnPinning;
  },
): Pinning<Data> {
  const pinsColumns = createMemo(
    () =>
      options.withColumnPinning ??
      (options.columnPinning !== undefined || options.onColumnPinningChange !== undefined),
  );
  const pinsRows = createMemo(
    () =>
      options.withRowPinning ??
      (options.rowPinning !== undefined ||
        options.onRowPinningChange !== undefined ||
        options.enableRowPinning !== undefined),
  );
  const givenColumns = () => options.columnPinning ?? options.tableOptions?.state?.columnPinning;
  const givenRows = createMemo(
    () =>
      options.rowPinning && {
        top: [...options.rowPinning.top],
        bottom: [...options.rowPinning.bottom],
      },
  );
  const columnPinning = createMemo(
    () => withUtilitiesFirst(givenColumns() ?? held.columnPinning(), held.utilities()),
    { lazy: true },
  );
  return {
    pinsColumns,
    pinsRows,
    options: {
      get enableColumnPinning() {
        return pinsColumns();
      },
      get enableRowPinning() {
        return pinsRows() && (options.enableRowPinning ?? true);
      },
      get state() {
        const rows = givenRows();
        return merge(
          pinsColumns()
            ? {
                get columnPinning() {
                  return columnPinning();
                },
              }
            : {},
          rows && { rowPinning: rows },
        );
      },
    },
  };
}

export function columnPinsOf<Data extends RowData>(store: DataGridStore<Data>): ColumnPins {
  if (!store.withColumnPinning) return new Map();
  const start = store.table.getStartVisibleLeafColumns();
  const end = store.table.getEndVisibleLeafColumns();
  return new Map<string, ColumnPin>([
    ...start.map((column, index): [string, ColumnPin] => [
      column.id,
      {
        width: widthOf(column),
        side: "start",
        offset: widthOfAll(start.slice(0, index)),
        isEdge: index === start.length - 1,
      },
    ]),
    ...end.map((column, index): [string, ColumnPin] => [
      column.id,
      {
        width: widthOf(column),
        side: "end",
        offset: widthOfAll(end.slice(index + 1)),
        isEdge: index === 0,
      },
    ]),
  ]);
}

export function headerRowsOf<Data extends RowData>(
  table: DataGridTable<Data>,
  isPinning: boolean,
): HeaderRow<Data>[] {
  const sides = isPinning
    ? [table.getStartHeaderGroups(), table.getCenterHeaderGroups(), table.getEndHeaderGroups()]
    : [table.getHeaderGroups()];
  return table.getHeaderGroups().map(({ id, depth }) => ({
    id,
    headers: headersInPlace(sides.flatMap((groups) => groups[depth]?.headers ?? [])),
  }));
}

export function pinOfHeader<Data extends RowData>(
  pins: ColumnPins,
  header: DataGridHeader<Data>,
): ColumnPin | undefined {
  const leaves = header
    .getLeafHeaders()
    .filter(({ subHeaders }) => subHeaders.length === 0)
    .map(({ column }) => pins.get(column.id));
  const first = leaves.at(0);
  const last = leaves.at(-1);
  if (first === undefined || last === undefined || first.side !== last.side) return undefined;
  if (first === last) return first;
  return first.side === "start"
    ? { side: "start", offset: first.offset, isEdge: last.isEdge }
    : { side: "end", offset: last.offset, isEdge: first.isEdge };
}

function withEveryFeature<Data extends RowData>(
  table: DataGridTable<Data>,
): Table<DataGridFeatures, Data> {
  return table as Table<DataGridFeatures, Data>;
}

export function rowSectionsOf<Data extends RowData>(store: DataGridStore<Data>): RowSections<Data> {
  return store.withRowPinning
    ? {
        top: table_getTopRows(withEveryFeature(store.table)),
        center: store.table.getCenterRows(),
        bottom: table_getBottomRows(withEveryFeature(store.table)),
      }
    : { top: [], center: store.table.getRowModel().rows, bottom: [] };
}

function keepsTreesOnOnePage<Data extends RowData>(store: DataGridStore<Data>): boolean {
  return store.withTreeData && store.table.options.paginateExpandedRows === false;
}

export function rowsOnEarlierPages<Data extends RowData>(store: DataGridStore<Data>): number {
  if (!store.withPagination || !Number.isFinite(store.pagination.pageSize)) return 0;
  const before = store.pagination.pageIndex * store.pagination.pageSize;
  const isNested = keepsTreesOnOnePage(store);
  if (store.table.options.manualPagination || !(store.withRowPinning || isNested)) return before;
  const earlier = store.table.getPrePaginatedRowModel().rows.slice(0, before);
  const isCounted = (row: DataGridRow<Data>) => !store.withRowPinning || !row.getIsPinned();
  return isNested ? countShown(earlier, isCounted) : earlier.filter(isCounted).length;
}

function rowsAroundThePage<Data extends RowData>(
  table: DataGridTable<Data>,
  rows: readonly DataGridRow<Data>[],
  page: readonly DataGridRow<Data>[],
): DataGridRow<Data>[] {
  const onPage = new Set(page.map(({ id }) => id));
  const start = Math.max(
    0,
    rows.findIndex(({ id }) => onPage.has(id)),
  );
  const isElsewhere = (row: DataGridRow<Data>) => !onPage.has(row.id) && !row.getIsPinned();
  return [
    ...rows.slice(0, start).filter(isElsewhere),
    ...table_getTopRows(withEveryFeature(table)),
    ...table.getCenterRows(),
    ...table_getBottomRows(withEveryFeature(table)),
    ...rows.slice(start).filter(isElsewhere),
  ];
}

export function followRowsAsShown<Data extends RowData>(
  table: DataGridTable<Data>,
  pinsRows: () => boolean,
): void {
  const unpinned = table.getRowsInDisplayOrder.bind(table);
  let from: readonly unknown[] = [undefined];
  let shown: DataGridRow<Data>[] = [];
  table.getRowsInDisplayOrder = () => {
    const rows = unpinned();
    const page = table.getRowModel().rows;
    const pinned = pinsRows() ? table.atoms.rowPinning.get() : undefined;
    const expanded = table.atoms.expanded.get();
    const now = [rows, page, pinned, expanded, table.options.keepPinnedRows];
    if (now.every((each, index) => each === from[index])) return shown;
    from = now;
    shown = pinned === undefined ? rows : rowsAroundThePage(table, rows, page);
    for (const [index, row] of shown.entries()) Object.assign(row, { _displayIndexCache: index });
    return shown;
  };
}

export function pinStyle(pin: ColumnPin | undefined, holdsWidth: boolean) {
  return (
    pin && {
      "--data-grid-pinned-offset": pin.offset,
      "max-width": holdsWidth ? pin.width : undefined,
      "min-width": holdsWidth ? pin.width : undefined,
    }
  );
}

export function pinAttributes(pin: ColumnPin | undefined) {
  return {
    "data-pinned": pin?.side,
    "data-pinned-edge": pin?.isEdge ? "" : undefined,
  };
}
