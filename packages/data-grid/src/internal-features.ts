import {
  columnFacetingFeature,
  columnFilteringFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createExpandedRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_arrHas,
  filterFn_arrIncludes,
  filterFn_arrIncludesAll,
  filterFn_arrIncludesSome,
  filterFn_between,
  filterFn_betweenInclusive,
  filterFn_empty,
  filterFn_endsWith,
  filterFn_equals,
  filterFn_equalsString,
  filterFn_equalsStringSensitive,
  filterFn_greaterThan,
  filterFn_greaterThanOrEqualTo,
  filterFn_inDateRange,
  filterFn_inNumberRange,
  filterFn_includesString,
  filterFn_includesStringSensitive,
  filterFn_lessThan,
  filterFn_lessThanOrEqualTo,
  filterFn_notEmpty,
  filterFn_startsWith,
  filterFn_weakEquals,
  globalFilteringFeature,
  type RowData,
  type RowModel,
  rowExpandingFeature,
  rowPaginationFeature,
  rowPinningFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_alphanumericCaseSensitive,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  sortFn_textCaseSensitive,
  type Table,
} from "#/src/internal-table-core.ts";
import {
  createFacetedLimits,
  createFacetedRows,
  createFacetedValues,
  createFilteredRows,
} from "#/src/internal-filtered-rows.ts";
import { solidReactivity } from "#/src/internal-reactivity.ts";
import { createReusingRowModel } from "#/src/internal-reusing-row-model.ts";
import type { DataGridColumnMeta, DataGridFeatures } from "#/src/types.ts";

function createSortedRows(
  table: Table<DataGridFeatures, RowData>,
): () => RowModel<DataGridFeatures, RowData> {
  return createSortedRowModel<DataGridFeatures, RowData>()(table);
}

type Rows = () => RowModel<DataGridFeatures, RowData>;

function lockedRows(table: Table<DataGridFeatures, RowData>): string {
  if (table.options.getRowCanExpand === undefined) return "";
  return table
    .getPreExpandedRowModel()
    .flatRows.filter((row) => row.subRows.length > 0 && !row.getCanExpand())
    .map(({ id }) => id)
    .join("\n");
}

function renewedWithLockedRows(
  table: Table<DataGridFeatures, RowData>,
  create: (table: Table<DataGridFeatures, RowData>) => Rows,
): Rows {
  let locked = "";
  let rows = create(table);
  return () => {
    const now = lockedRows(table);
    if (now !== locked) {
      locked = now;
      rows = create(table);
    }
    return rows();
  };
}

function createExpandedRows(table: Table<DataGridFeatures, RowData>): Rows {
  return renewedWithLockedRows(table, createExpandedRowModel<DataGridFeatures, RowData>());
}

function createPageOfRows(table: Table<DataGridFeatures, RowData>): Rows {
  return renewedWithLockedRows(table, createPaginatedRowModel<DataGridFeatures, RowData>());
}

export const dataGridFeatures = {
  coreReactivityFeature: solidReactivity,
  columnMeta: {} as DataGridColumnMeta,
  coreRowModel: createReusingRowModel,
  columnFacetingFeature,
  columnFilteringFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  expandedRowModel: createExpandedRows,
  facetedMinMaxValues: createFacetedLimits,
  facetedRowModel: createFacetedRows,
  facetedUniqueValues: createFacetedValues,
  filteredRowModel: createFilteredRows,
  filterFns: {
    arrHas: filterFn_arrHas,
    arrIncludes: filterFn_arrIncludes,
    arrIncludesAll: filterFn_arrIncludesAll,
    arrIncludesSome: filterFn_arrIncludesSome,
    between: filterFn_between,
    betweenInclusive: filterFn_betweenInclusive,
    empty: filterFn_empty,
    endsWith: filterFn_endsWith,
    equals: filterFn_equals,
    equalsString: filterFn_equalsString,
    equalsStringSensitive: filterFn_equalsStringSensitive,
    greaterThan: filterFn_greaterThan,
    greaterThanOrEqualTo: filterFn_greaterThanOrEqualTo,
    inDateRange: filterFn_inDateRange,
    inNumberRange: filterFn_inNumberRange,
    includesString: filterFn_includesString,
    includesStringSensitive: filterFn_includesStringSensitive,
    lessThan: filterFn_lessThan,
    lessThanOrEqualTo: filterFn_lessThanOrEqualTo,
    notEmpty: filterFn_notEmpty,
    startsWith: filterFn_startsWith,
    weakEquals: filterFn_weakEquals,
  },
  globalFilteringFeature,
  paginatedRowModel: createPageOfRows,
  rowExpandingFeature,
  rowPaginationFeature,
  rowPinningFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortedRowModel: createSortedRows,
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    alphanumericCaseSensitive: sortFn_alphanumericCaseSensitive,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
    textCaseSensitive: sortFn_textCaseSensitive,
  },
} as const;
