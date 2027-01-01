import {
  createFacetedMinMaxValues,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  type RowData,
  type RowModel,
  type Table,
} from "#/src/internal-table-core.ts";
import type { DataGridFeatures } from "#/src/types.ts";

type GridTable = Table<DataGridFeatures, RowData>;
type Rows = () => RowModel<DataGridFeatures, RowData>;

type WithCleanRows = { _filteredClean?: unknown };

function withoutTheFiltersThatAreOff(table: GridTable & WithCleanRows): GridTable {
  const atoms = Object.create(table.atoms, {
    columnFilters: {
      get: () => (table.options.enableColumnFilters ? table.atoms.columnFilters : undefined),
    },
    globalFilter: {
      get: () => (table.options.enableGlobalFilter ? table.atoms.globalFilter : undefined),
    },
  });
  return Object.create(table, {
    atoms: { value: atoms },
    _filteredClean: {
      get: () => table._filteredClean,
      set: (rows: unknown) => {
        table._filteredClean = rows;
      },
    },
  });
}

export function createFilteredRows(table: GridTable): Rows {
  const filtering = withoutTheFiltersThatAreOff(table);
  const waysToFilter = () => {
    const { filterFromLeafRows, globalFilterFn, maxLeafRowFilterDepth } = table.options;
    return [filterFromLeafRows, globalFilterFn, maxLeafRowFilterDepth] as const;
  };
  let rows: Rows | undefined;
  let ways: ReturnType<typeof waysToFilter> | undefined;
  return () => {
    const now = waysToFilter();
    if (!rows || now.some((way, index) => way !== ways?.[index])) {
      rows = createFilteredRowModel<DataGridFeatures, RowData>()(filtering);
      ways = now;
    }
    return rows();
  };
}

export function createFacetedRows(table: GridTable, columnId: string): Rows {
  const withoutItsOwnFilter = createFacetedRowModel<DataGridFeatures, RowData>()(table, columnId);
  return () =>
    table.options.manualFiltering ? table.getPreFilteredRowModel() : withoutItsOwnFilter();
}

export function createFacetedValues(
  table: GridTable,
  columnId: string,
): () => Map<unknown, number> {
  return createFacetedUniqueValues<DataGridFeatures, RowData>()(table, columnId);
}

export function createFacetedLimits(
  table: GridTable,
  columnId: string,
): () => [number, number] | undefined {
  return createFacetedMinMaxValues<DataGridFeatures, RowData>()(table, columnId);
}
