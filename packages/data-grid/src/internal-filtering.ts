import { createMemo } from "solid-js";
import { plainOf } from "#/src/internal-records.ts";
import type { RowData, TableOptions } from "#/src/internal-table-core.ts";
import type {
  DataGridColumnDef,
  DataGridColumnFilters,
  DataGridFacetedValue,
  DataGridFeatures,
  DataGridOptions,
  DataGridTable,
} from "#/src/types.ts";

function asksForAFilter<Data extends RowData>(column: DataGridColumnDef<Data>): boolean {
  return (
    column.enableColumnFilter === true ||
    column.filterFn !== undefined ||
    ("columns" in column && column.columns !== undefined && column.columns.some(asksForAFilter))
  );
}

function isPlain(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value))
  );
}

function isDate(value: unknown): value is Date {
  return Object.prototype.toString.call(value) === "[object Date]";
}

export function isAlike(one: unknown, other: unknown): boolean {
  if (Object.is(one, other)) return true;
  if (Array.isArray(one) && Array.isArray(other)) {
    return one.length === other.length && one.every((item, index) => isAlike(item, other[index]));
  }
  if (isDate(one) && isDate(other)) return Object.is(one.getTime(), other.getTime());
  if (!isPlain(one) || !isPlain(other)) return false;
  const keys = Object.keys(one);
  return (
    keys.length === Object.keys(other).length &&
    keys.every((key) => key in other && isAlike(one[key], other[key]))
  );
}

export function createFilteringOptions<Data extends RowData>(
  options: DataGridOptions<Data>,
  columns: () => readonly DataGridColumnDef<Data>[],
): Partial<TableOptions<DataGridFeatures, Data>> {
  const filtersColumns = createMemo(
    () =>
      options.withFiltering ?? (options.manualFiltering === true || columns().some(asksForAFilter)),
  );
  const searches = createMemo(
    () =>
      options.withGlobalFilter ??
      (options.globalFilter !== undefined || options.onGlobalFilterChange !== undefined),
  );
  const columnFilters = createMemo(
    () => options.columnFilters?.map(({ id, value }) => ({ id, value: plainOf(value) })),
    { equals: isAlike },
  );
  const globalFilter = createMemo(() => plainOf(options.globalFilter), { equals: isAlike });
  return {
    get enableColumnFilters() {
      return filtersColumns();
    },
    get enableGlobalFilter() {
      return searches();
    },
    get manualFiltering() {
      return filtersColumns() || searches() ? options.manualFiltering : true;
    },
    get state() {
      const [filters, search] = [columnFilters(), globalFilter()];
      return {
        ...(filters && { columnFilters: filters }),
        ...(search !== undefined && { globalFilter: search }),
      };
    },
  };
}

export function isBlank(value: unknown): boolean {
  return value === undefined || value === null || value === "";
}

export function withFilter(
  filters: DataGridColumnFilters,
  id: string,
  value: unknown,
): DataGridColumnFilters {
  if (isBlank(value)) return filters.filter((filter) => filter.id !== id);
  const held = filters.find((filter) => filter.id === id);
  if (held && isAlike(held.value, value)) return filters;
  return held
    ? filters.map((filter) => (filter.id === id ? { id, value } : filter))
    : filters.concat({ id, value });
}

export function isFiltered<Data extends RowData>(table: DataGridTable<Data>): boolean {
  return Object.values(filtersThatAreOn(table)).some((filter) => filter !== undefined);
}

export function facetCountsOf<Data extends RowData>(
  table: DataGridTable<Data>,
  columnId: string,
): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const [value, count] of table.getColumn(columnId)?.getFacetedUniqueValues() ?? []) {
    for (const item of [value].flat().filter((each) => !isBlank(each))) {
      const text = String(item);
      counts.set(text, (counts.get(text) ?? 0) + count);
    }
  }
  return counts;
}

export function facetedValuesOf<Data extends RowData>(
  table: DataGridTable<Data>,
  columnId: string,
): DataGridFacetedValue[] {
  return [...facetCountsOf(table, columnId).keys()]
    .toSorted()
    .map((value) => ({ value, label: value }));
}

export function filtersThatAreOn<Data extends RowData>(table: DataGridTable<Data>) {
  const columnFilters = table.atoms.columnFilters.get();
  const globalFilter = table.atoms.globalFilter.get();
  return {
    columnFilters:
      table.options.enableColumnFilters && columnFilters.length > 0 ? columnFilters : undefined,
    globalFilter:
      table.options.enableGlobalFilter && !isBlank(globalFilter) ? globalFilter : undefined,
  };
}

export function itemsThatMatch<Item extends { readonly label: string }>(
  items: readonly Item[],
  search: string,
): Item[] {
  const sought = search.trim().toLowerCase();
  return items.filter(({ label }) => label.toLowerCase().includes(sought));
}
