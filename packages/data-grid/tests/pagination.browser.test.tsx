import { createSignal, createStore, flush, merge } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type { DataGridOptions, DataGridPagination, DataGridStore } from "#/src/index.ts";
import { mount } from "#/tests/support/harness.ts";

type Person = { id: string; name: string };

const columns = [{ accessorKey: "name" as const, header: "Name", enableSorting: true }];
const peopleOf = (ids: string) => Array.from(ids, (id) => ({ id, name: id.toUpperCase() }));

function pagesOf(options: Partial<DataGridOptions<Person>> = {}, ids = "abcdefg") {
  return mount(() => {
    const [given, give] = createSignal(options);
    const [data, setData] = createSignal<readonly Person[]>(peopleOf(ids));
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

const go = (grid: DataGridStore<Person>, page: number) => {
  grid.table.setPageIndex(page);
  flush();
  return shown(grid);
};

test("every row is on one page until a setting of pages is given", () => {
  const { grid, give } = pagesOf({}, "abcdefghijkl");
  expect([grid.withPagination, shown(grid)]).toEqual([false, "abcdefghijkl"]);
  give({ onPaginationChange: undefined, pageSize: 5 });
  flush();
  expect([grid.withPagination, shown(grid)]).toEqual([true, "abcde"]);
});

test.for<[string, Partial<DataGridOptions<Person>>]>([
  ["pagination", { pagination: { pageIndex: 0, pageSize: 10 } }],
  ["onPaginationChange", { onPaginationChange: () => {} }],
  ["pageSize", { pageSize: 10 }],
  ["pageCount", { pageCount: 2 }],
  ["rowCount", { rowCount: 12 }],
])("%s alone cuts the rows into pages of ten", ([, options]) => {
  const { grid } = pagesOf(options, "abcdefghijkl");
  expect([grid.withPagination, shown(grid)]).toEqual([true, "abcdefghij"]);
});

test("the table moves over the pages and knows how many there are", () => {
  const { grid } = pagesOf({ pageSize: 3 });
  expect([grid.table.getPageCount(), go(grid, 1), go(grid, 2), go(grid, 9)]).toEqual([
    3,
    "def",
    "g",
    "g",
  ]);
  expect(grid.pagination).toEqual({ pageIndex: 2, pageSize: 3 });
});

test("a grid starts on the page that initialState names", () => {
  const { grid } = pagesOf({
    pageSize: 3,
    tableOptions: { initialState: { pagination: { pageIndex: 1, pageSize: 2 } } },
  });
  expect(shown(grid)).toBe("cd");
});

test("a new pageSize keeps the first row of the page in view", () => {
  const { grid, give } = pagesOf({ pageSize: 2 });
  go(grid, 2);
  give({ pageSize: 3 });
  flush();
  expect([shown(grid), grid.pagination]).toEqual(["def", { pageIndex: 1, pageSize: 3 }]);
});

test("a sort or new records go back to the first page, unless autoResetPageIndex is false", () => {
  const after = (options: Partial<DataGridOptions<Person>>) => {
    const { grid, setData } = pagesOf({ pageSize: 3, ...options });
    go(grid, 1);
    grid.table.setSorting([{ id: "name", desc: true }]);
    flush();
    const sorted = shown(grid);
    go(grid, 1);
    setData(peopleOf("abcdefgh"));
    flush();
    return [sorted, shown(grid)];
  };
  expect(after({})).toEqual(["gfe", "hgf"]);
  expect(after({ autoResetPageIndex: false })).toEqual(["dcb", "edc"]);
});

test("when the page has gone, the last one is shown", () => {
  const { grid, setData } = pagesOf({ pageSize: 3, autoResetPageIndex: false });
  go(grid, 2);
  setData(peopleOf("abcd"));
  flush();
  expect([shown(grid), grid.pagination.pageIndex]).toEqual(["d", 1]);
  setData([]);
  flush();
  expect(grid.pagination.pageIndex).toBe(1);
});

test("an app that holds the page hears each change and decides", () => {
  const heard = vi.fn();
  const { grid, give, setData } = pagesOf({
    pagination: { pageIndex: 1, pageSize: 3 },
    onPaginationChange: heard,
  });
  const told = () => {
    const [update] = heard.mock.lastCall ?? [];
    return typeof update === "function" ? update(grid.pagination) : update;
  };
  expect([shown(grid), heard.mock.calls.length]).toEqual(["def", 0]);
  expect([go(grid, 2), told()]).toEqual(["def", { pageIndex: 2, pageSize: 3 }]);
  give({ pagination: { pageIndex: 2, pageSize: 3 }, onPaginationChange: heard });
  flush();
  expect(shown(grid)).toBe("g");
  setData(peopleOf("abcdefgh"));
  flush();
  expect([shown(grid), told()]).toEqual(["gh", { pageIndex: 0, pageSize: 3 }]);
});

test("an app may hold the page in a Solid store that it writes in place", () => {
  const { grid, setPage } = mount(() => {
    const [page, setPage] = createStore<DataGridPagination>({ pageIndex: 0, pageSize: 3 });
    const grid = createDataGrid<Person>({
      data: peopleOf("abcdefg"),
      columns,
      getRowId: ({ id }) => id,
      pagination: page,
    });
    return { grid, setPage };
  });
  setPage((page) => {
    page.pageIndex = 2;
  });
  flush();
  expect(shown(grid)).toBe("g");
});

test("with manualPagination every record given is on the page, and new ones leave the page as it is", () => {
  const { grid, setData } = pagesOf({ manualPagination: true, pageSize: 3, rowCount: 8 }, "abc");
  expect([shown(grid), grid.table.getPageCount()]).toEqual(["abc", 3]);
  expect(go(grid, 2)).toBe("abc");
  setData(peopleOf("gh"));
  flush();
  expect([shown(grid), grid.pagination.pageIndex]).toEqual(["gh", 2]);
});

test("pages of an unknown number go on", () => {
  const { grid } = pagesOf({ manualPagination: true, pageSize: 3 }, "abc");
  go(grid, 7);
  expect(grid.pagination.pageIndex).toBe(7);
  expect([grid.table.getPageCount(), grid.table.getCanNextPage()]).toEqual([-1, true]);
  grid.table.nextPage();
  flush();
  expect(grid.pagination.pageIndex).toBe(8);
});

test("getRowCounts counts the rows of every page, the selected and the loaded ones", () => {
  const { grid } = pagesOf({ pageSize: 3, withRowSelection: true });
  grid.table.setRowSelection({ a: true, g: true });
  flush();
  expect(grid.getRowCounts()).toEqual({ total: 7, filtered: 7, selected: 2, loaded: 7 });
  const server = (rowCount?: number) =>
    pagesOf({ manualPagination: true, rowCount }, "abc").grid.getRowCounts();
  expect(server(40)).toEqual({ total: 40, filtered: 40, selected: 0, loaded: 3 });
  expect(server()).toEqual({ total: null, filtered: null, selected: 0, loaded: 3 });
});

test.for<[string, Partial<DataGridOptions<Person>>]>([
  ["row numbers", { withRowNumbers: true }],
  ["boxes", { withRowSelection: true }],
  ["another header", { columns: [{ accessorKey: "name", header: "Nom" }] }],
])("%s shown later leave the page as it is", ([, options]) => {
  const { grid, give } = pagesOf({ pageSize: 3 });
  go(grid, 1);
  give({ pageSize: 3, ...options });
  flush();
  expect(shown(grid)).toBe("def");
});

test("a pageSize below one, or that is no number, shows one row", () => {
  const { grid, give } = pagesOf({ pageSize: 0 });
  expect([shown(grid), grid.table.getPageCount()]).toEqual(["a", 7]);
  give({ pageSize: 3 });
  flush();
  give({ pageSize: Number.NaN });
  flush();
  expect(shown(grid)).toBe("a");
  give({ pageSize: 3 });
  flush();
  expect(shown(grid)).toBe("abc");
});

test("an app that holds a page before the first is asked for the first", () => {
  const heard = vi.fn();
  const { give } = pagesOf({
    pagination: { pageIndex: 0, pageSize: 3 },
    onPaginationChange: heard,
  });
  give({ pagination: { pageIndex: -1, pageSize: 3 }, onPaginationChange: heard });
  flush();
  const [update] = heard.mock.lastCall ?? [];
  expect(update({ pageIndex: -1, pageSize: 3 })).toEqual({ pageIndex: 0, pageSize: 3 });
});

test("a new pageSize and fewer records at once show the last page of the new size", () => {
  const { grid, give } = pagesOf({ pageSize: 2, autoResetPageIndex: false });
  go(grid, 3);
  give({ data: peopleOf("abcde"), pageSize: 1, autoResetPageIndex: false });
  flush();
  expect([shown(grid), grid.pagination.pageIndex]).toEqual(["e", 4]);
});

test("a grid that starts past its last page shows the last one", () => {
  const { grid } = pagesOf({
    pageSize: 3,
    tableOptions: { initialState: { pagination: { pageIndex: 9, pageSize: 3 } } },
  });
  expect(shown(grid)).toBe("g");
});

test("another option given with the same sorting leaves the page, and a new pageSize keeps its row", () => {
  const sorting = [{ id: "name", desc: false }];
  const { grid, give } = pagesOf({ pageSize: 2, sorting });
  go(grid, 2);
  give({ pageSize: 2, sorting, withRowNumbers: true });
  flush();
  expect(shown(grid)).toBe("ef");
  give({ pageSize: 3, sorting });
  flush();
  expect(shown(grid)).toBe("def");
});

test("the size that the user already chose, given with fewer records, shows a page that exists", () => {
  const { grid, give } = pagesOf({ pageSize: 3, autoResetPageIndex: false });
  grid.table.setPageSize(1);
  flush();
  go(grid, 6);
  give({ data: peopleOf("abc"), pageSize: 1, autoResetPageIndex: false });
  flush();
  expect([shown(grid), grid.pagination.pageIndex]).toEqual(["c", 2]);
});

test("a size that is no number leaves the size that the user chooses", () => {
  const { grid } = pagesOf({ pageSize: Number.NaN });
  grid.table.setPageSize(3);
  flush();
  expect(shown(grid)).toBe("abc");
});

test("pages turned on again start at the first one", () => {
  const { grid, give } = pagesOf({ pageSize: 3 });
  go(grid, 2);
  give({});
  flush();
  give({ data: peopleOf("tuvwxyz"), pageSize: 3 });
  flush();
  expect(shown(grid)).toBe("tuv");
});
