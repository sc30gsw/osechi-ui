import { createSignal, createStore, flush, merge } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { booleanOperators, numberOperators, stringOperators } from "#/src/constants.ts";
import { numberFilterFn } from "#/src/number-filter-fn.ts";
import { textFilterFn } from "#/src/text-filter-fn.ts";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import { createOperatorFilterFn } from "#/src/create-operator-filter-fn.ts";
import { fuzzyFilter } from "#/src/fuzzy-filter.ts";
import { fuzzySort } from "#/src/fuzzy-sort.ts";
import type { DataGridOptions, DataGridStore } from "#/src/index.ts";
import { selectFilterFn } from "#/src/select-filter-fn.ts";
import { mount } from "#/tests/support/harness.ts";

type Person = {
  id: string;
  name: string | null;
  age: number;
  team: string;
  isOut: boolean;
  tags?: string[];
  staff?: Person[];
};

const column = createDataGridColumnHelper<Person>();
const columns = column.columns([
  column.accessor("name", { enableSorting: true, filterFn: textFilterFn }),
  column.accessor("age", { filterFn: numberFilterFn }),
  column.accessor("team", {}),
  column.accessor("isOut", { filterFn: createOperatorFilterFn(booleanOperators) }),
  column.accessor("tags", { filterFn: selectFilterFn }),
]);
const people: Person[] = [
  { id: "a", name: "Ada", age: 30, team: "x", isOut: true, tags: ["red", "blue"] },
  { id: "b", name: "bo", age: 25, team: "y", isOut: false, tags: ["red"] },
  { id: "c", name: "Cyda", age: 35, team: "x", isOut: false },
  { id: "d", name: null, age: 25, team: "y", isOut: true, tags: [] },
];

function gridOf(options: Partial<DataGridOptions<Person>> = {}) {
  return mount(() => {
    const [given, give] = createSignal(options);
    const [data, setData] = createSignal<readonly Person[]>(people);
    const defaults = { data, columns, getRowId: ({ id }: Person) => id };
    const grid = createDataGrid<Person>(merge(defaults, given) as DataGridOptions<Person>);
    return { grid, give, setData };
  });
}

const shown = ({ table }: DataGridStore<Person>) =>
  table
    .getRowModel()
    .rows.map(({ id }) => id)
    .join("");

function filteredBy(grid: DataGridStore<Person>, id: string, value: unknown) {
  grid.setColumnFilter(id, value);
  flush();
  return shown(grid);
}

test.each([
  { id: "name", operator: "contains", value: "DA", rows: "ac" },
  { id: "name", operator: "equals", value: "ada", rows: "a" },
  { id: "name", operator: "startsWith", value: "c", rows: "c" },
  { id: "name", operator: "endsWith", value: "a", rows: "ac" },
  { id: "name", operator: "isEmpty", value: undefined, rows: "d" },
  { id: "name", operator: "isNotEmpty", value: "", rows: "abc" },
  { id: "age", operator: "eq", value: "25", rows: "bd" },
  { id: "age", operator: "neq", value: 25, rows: "ac" },
  { id: "age", operator: "gt", value: 30, rows: "c" },
  { id: "age", operator: "lt", value: 30, rows: "bd" },
  { id: "age", operator: "gte", value: 30, rows: "ac" },
  { id: "age", operator: "lte", value: 30, rows: "abd" },
  { id: "isOut", operator: "isTrue", value: undefined, rows: "ad" },
  { id: "isOut", operator: "isFalse", value: undefined, rows: "bc" },
  { id: "name", operator: "contains", value: "", rows: "abcd" },
  { id: "name", operator: "unknown", value: "Ada", rows: "abcd" },
])("$id $operator $value leaves $rows", ({ id, operator, value, rows }) => {
  expect(filteredBy(gridOf().grid, id, { operator, value })).toBe(rows);
});

test("the operators have an id each, and a filter without one leaves every row", () => {
  const ids = [stringOperators, numberOperators, booleanOperators].map(
    (operators) => new Set(operators.map(({ value }) => value)).size,
  );
  expect(ids).toEqual([6, 6, 2]);
  expect(filteredBy(gridOf().grid, "name", "Ada")).toBe("abcd");
});

test("a list of values leaves the rows that have one of them", () => {
  const { grid } = gridOf();
  expect(filteredBy(grid, "tags", ["blue"])).toBe("a");
  expect(filteredBy(grid, "tags", "red")).toBe("ab");
  expect(filteredBy(grid, "tags", [null, ""])).toBe("abcd");
});

test("an empty value takes the filter of a column away, and another value keeps its place", () => {
  const { grid } = gridOf();
  const filters = () => grid.columnFilters.map(({ id, value }) => `${id} ${String(value)}`);
  grid.setColumnFilter("team", "x");
  grid.setColumnFilter("tags", "red");
  grid.setColumnFilter("team", "y");
  flush();
  expect(filters()).toEqual(["team y", "tags red"]);
  expect(grid.getColumnFilterValue("team")).toBe("y");
  grid.setColumnFilter("team", null);
  grid.setColumnFilter("tags", "");
  flush();
  expect(filters()).toEqual([]);
});

test("columns filter once one asks for it, also inside a group, but not one that refuses", () => {
  const canFilter = (options: Partial<DataGridOptions<Person>>) =>
    gridOf(options)
      .grid.table.getAllLeafColumns()
      .filter((each) => each.getCanFilter())
      .map(({ id }) => id)
      .join(" ");
  const plain = column.columns([column.accessor("name", {}), column.accessor("team", {})]);
  const asking = column.columns([
    column.accessor("name", { enableColumnFilter: true }),
    column.accessor("team", {}),
    column.accessor("age", { enableColumnFilter: false }),
  ]);
  expect(canFilter({ columns: plain })).toBe("");
  expect(canFilter({ columns: plain, withFiltering: true })).toBe("name team");
  expect(canFilter({ columns: plain, manualFiltering: true })).toBe("name team");
  expect(canFilter({ columns: asking })).toBe("name team");
  expect(canFilter({ columns: [column.group({ id: "all", columns: asking })] })).toBe("name team");
  expect(canFilter({ withFiltering: false })).toBe("");
});

test("a column that cannot be filtered takes no filter", () => {
  const { grid } = gridOf({ withFiltering: false });
  expect(filteredBy(grid, "team", "x")).toBe("abcd");
  expect(grid.columnFilters).toEqual([]);
});

test("the app holds the filters while it gives them, and hears of each change", () => {
  const onColumnFiltersChange = vi.fn();
  const columnFilters = [{ id: "team", value: "x" }];
  const { grid, give } = gridOf({ columnFilters, onColumnFiltersChange });
  expect(shown(grid)).toBe("ac");
  expect(filteredBy(grid, "team", "y")).toBe("ac");
  const [change] = onColumnFiltersChange.mock.calls[0] ?? [];
  expect(change(columnFilters)).toEqual([{ id: "team", value: "y" }]);
  give({ columnFilters: [{ id: "team", value: "y" }] });
  flush();
  expect(shown(grid)).toBe("bd");
});

test("a search leaves the rows with the text in any column", () => {
  const { grid, give } = gridOf({ globalFilter: "da" });
  expect(shown(grid)).toBe("ac");
  give({ globalFilter: "25" });
  flush();
  expect(shown(grid)).toBe("bd");
  give({ globalFilter: "" });
  flush();
  expect(shown(grid)).toBe("abcd");
});

test("the grid holds the search when the app gives none, and a search and a filter both count", () => {
  const { grid } = gridOf({ withGlobalFilter: true });
  grid.table.setGlobalFilter("a");
  flush();
  expect([grid.globalFilter, shown(grid)]).toEqual(["a", "ac"]);
  expect(filteredBy(grid, "age", { operator: "gt", value: 30 })).toBe("c");
});

test("what is turned off filters nothing, while the other goes on", () => {
  const columnFilters = [{ id: "team", value: "x" }];
  const { grid, give } = gridOf({ columnFilters, globalFilter: "da" });
  give({ columnFilters, globalFilter: "bo", withFiltering: false });
  flush();
  expect(shown(grid)).toBe("b");
  give({ columnFilters, globalFilter: "bo", withGlobalFilter: false });
  flush();
  expect(shown(grid)).toBe("ac");
  give({ columnFilters, globalFilter: "bo" });
  flush();
  expect(shown(grid)).toBe("");
});

test("with manualFiltering the app filters, and the filters are only held", () => {
  const { grid } = gridOf({ manualFiltering: true, withGlobalFilter: true });
  expect(filteredBy(grid, "team", "x")).toBe("abcd");
  expect(grid.columnFilters).toEqual([{ id: "team", value: "x" }]);
  expect(grid.getRowCounts()).toMatchObject({ total: 4, filtered: 4 });
});

test("a fuzzy search passes texts with letters left out, and the closest comes first", () => {
  const { grid } = gridOf({
    columns: column.columns([
      column.accessor("name", {
        enableSorting: true,
        filterFn: fuzzyFilter,
        sortFn: fuzzySort,
      }),
    ]),
    sorting: [{ id: "name", desc: false }],
  });
  expect(filteredBy(grid, "name", "da")).toBe("ac");
  expect(filteredBy(grid, "name", "cd")).toBe("c");
  expect(filteredBy(grid, "name", undefined)).toHaveLength(4);
});

test("a search follows another way to match, and what is turned off and on again", () => {
  const found = (options: Partial<DataGridOptions<Person>>) => {
    give({ globalFilter: "cd", withFaceting: true, ...options });
    flush();
    return shown(grid);
  };
  const { grid, give } = gridOf({ globalFilter: "cd" });
  expect(shown(grid)).toBe("");
  expect(found({ globalFilterFn: fuzzyFilter })).toBe("c");
  expect(found({})).toBe("");
  const inTheTeam = { columnFilters: [{ id: "team", value: "x" }], globalFilter: "ada" };
  const teams = () => grid.getFacetedUniqueValues("team").map(({ value }) => value);
  expect([found(inTheTeam), teams()]).toEqual(["a", ["x"]]);
  expect(found({ ...inTheTeam, withGlobalFilter: false })).toBe("ac");
  expect([found(inTheTeam), teams()]).toEqual(["a", ["x"]]);
});

test("a filter in a store of the app is followed when it is written in place", () => {
  const { grid, setFilters } = mount(() => {
    const [columnFilters, setFilters] = createStore([
      { id: "age", value: { operator: "gt", value: 30 } },
    ]);
    const grid = createDataGrid<Person>({
      data: people,
      columns,
      columnFilters,
      getRowId: ({ id }) => id,
    });
    return { grid, setFilters };
  });
  expect(shown(grid)).toBe("c");
  setFilters((filters) => {
    if (filters[0]) filters[0].value.value = 26;
  });
  flush();
  expect(shown(grid)).toBe("ac");
});

test("a new filter or search goes back to the first page, and the same one again does not", () => {
  const filters = () => [{ id: "team", value: "x" }];
  const { grid, give } = gridOf({ pageSize: 1, columnFilters: filters() });
  const turn = () => {
    grid.table.setPageIndex(1);
    flush();
  };
  const pageAfter = (options: Partial<DataGridOptions<Person>>) => {
    give({ pageSize: 1, ...options });
    flush();
    return grid.pagination.pageIndex;
  };
  turn();
  expect(pageAfter({ columnFilters: filters() })).toBe(1);
  expect(pageAfter({ columnFilters: [{ id: "team", value: "y" }] })).toBe(0);
  turn();
  expect(pageAfter({ columnFilters: [{ id: "team", value: "y" }], globalFilter: "2" })).toBe(0);
  turn();
  expect(pageAfter({ columnFilters: [{ id: "team", value: "x" }], withFiltering: false })).toBe(0);
  turn();
  expect(pageAfter({ columnFilters: [{ id: "team", value: "y" }], withFiltering: false })).toBe(1);
  const chosen = (value: string) => ({ columnFilters: [{ id: "team", value: new Set([value]) }] });
  pageAfter({ ...chosen("x"), manualFiltering: true });
  turn();
  expect(pageAfter({ ...chosen("y"), manualFiltering: true })).toBe(0);
});

test("filters turned on with none set leave the page, and so do equal dates made again", () => {
  const pages = { pageSize: 2, onPaginationChange: undefined } as const;
  const { give, grid } = gridOf({ ...pages, withFiltering: false, withGlobalFilter: false });
  grid.table.setPageIndex(1);
  flush();
  give({ ...pages, withFiltering: true, withGlobalFilter: true });
  flush();
  expect(grid.pagination.pageIndex).toBe(1);
  const since = () => [{ id: "age", value: [new Date(0)] }];
  const passes = { ...pages, manualFiltering: true, autoResetPageIndex: true };
  give({ ...passes, columnFilters: since() });
  flush();
  grid.table.setPageIndex(1);
  flush();
  give({ ...passes, columnFilters: since() });
  flush();
  expect(grid.pagination.pageIndex).toBe(1);
});

test("an operator of the app takes the place of a built-in one with its id", () => {
  const near = createOperatorFilterFn([
    ...numberOperators,
    {
      label: "≈",
      value: "eq",
      filterFn: (row, id, value: number) => Math.abs(row.getValue<number>(id) - value) < 3,
    },
  ]);
  const { grid } = gridOf({ columns: [{ accessorKey: "age", filterFn: near }] });
  expect(filteredBy(grid, "age", { operator: "eq", value: 27 })).toBe("bd");
});

test("a filter function of the app can call those of the grid with the filter itself", () => {
  const { grid } = gridOf({
    columns: [
      {
        accessorKey: "name",
        filterFn: (row, id, value: string) =>
          textFilterFn(row, id, { operator: "contains", value }) &&
          selectFilterFn(row, "team", "x"),
      },
      {
        accessorKey: "age",
        filterFn: (row, id, value: number) => !numberFilterFn(row, id, { operator: "gt", value }),
      },
      { accessorKey: "team" },
    ],
  });
  expect(filteredBy(grid, "name", "a")).toBe("ac");
  expect(filteredBy(grid, "age", 30)).toBe("a");
});

test("the store tells which ways to filter are on", () => {
  const tells = (options: Partial<DataGridOptions<Person>>) => {
    const { withFaceting, withFiltering, withGlobalFilter } = gridOf(options).grid;
    return [withFiltering, withGlobalFilter, withFaceting];
  };
  expect(tells({ columns: [{ accessorKey: "name" }] })).toEqual([false, false, false]);
  expect(tells({ globalFilter: "", withFaceting: true })).toEqual([true, true, true]);
});

test("the counts tell the rows that the filters leave", () => {
  const { grid } = gridOf();
  filteredBy(grid, "team", "x");
  expect(grid.getRowCounts()).toEqual({ total: 4, filtered: 2, selected: 0, loaded: 4 });
});

test("a row with a matching row inside stays only with filterFromLeafRows", () => {
  const [boss, ...rest] = people as [Person, ...Person[]];
  const data = [{ ...boss, name: "Zoe", staff: rest }];
  const tableOptions = { getSubRows: ({ staff }: Person) => staff };
  const { grid, give } = gridOf({ data, tableOptions });
  const filter = { operator: "startsWith", value: "b" };
  expect(filteredBy(grid, "name", filter)).toBe("");
  give({ data, tableOptions, filterFromLeafRows: true });
  flush();
  expect(grid.table.getFilteredRowModel().flatRows.map(({ id }) => id)).toEqual(["a", "b"]);
});

test("the values of a column are those that the other filters leave, sorted, each once", () => {
  const { grid, give } = gridOf({ withFaceting: true });
  const valuesOf = (id: string) => grid.getFacetedUniqueValues(id).map(({ value }) => value);
  expect(valuesOf("tags")).toEqual(["blue", "red"]);
  expect(valuesOf("name")).toEqual(["Ada", "Cyda", "bo"]);
  expect(grid.getFacetedMinMaxValues("age")).toEqual([25, 35]);
  filteredBy(grid, "team", "y");
  expect(valuesOf("tags")).toEqual(["red"]);
  expect(valuesOf("team")).toEqual(["x", "y"]);
  expect(grid.getFacetedMinMaxValues("age")).toEqual([25, 25]);
  give({});
  flush();
  expect([valuesOf("tags"), grid.getFacetedMinMaxValues("age")]).toEqual([[], undefined]);
});
