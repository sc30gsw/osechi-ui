import { createSignal, createStore, flush, merge } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type { DataGridOptions, DataGridSorting, DataGridStore } from "#/src/index.ts";
import { mount } from "#/tests/support/harness.ts";

type Person = { id: string; name: string; age: number; team: string };

const column = createDataGridColumnHelper<Person>();
const columns = column.columns([
  column.accessor("name", { enableSorting: true }),
  column.accessor("age", { enableSorting: true }),
  column.accessor("team", {}),
]);
const people: Person[] = [
  { id: "a", name: "Ada", age: 30, team: "x" },
  { id: "b", name: "bo", age: 25, team: "y" },
  { id: "c", name: "Cy", age: 35, team: "x" },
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

const order = ({ table }: DataGridStore<Person>) =>
  table
    .getRowModel()
    .rows.map(({ id }) => id)
    .join("");

function press(grid: DataGridStore<Person>, id: string, shiftKey = false) {
  grid.table.getColumn(id)?.getToggleSortingHandler()?.({ shiftKey });
  flush();
  return grid.sorting.map((each) => `${each.id} ${each.desc ? "down" : "up"}`).join(", ");
}

test("text goes up, down and back, and numbers go down, up and back", () => {
  const { grid } = gridOf();
  expect(["name", "name", "name"].map((id) => press(grid, id))).toEqual([
    "name up",
    "name down",
    "",
  ]);
  expect(["age", "age", "age"].map((id) => press(grid, id))).toEqual(["age down", "age up", ""]);
});

test("the rows follow the sorting, and a column without enableSorting leaves them", () => {
  const { grid } = gridOf();
  press(grid, "age");
  expect(order(grid)).toBe("cab");
  press(grid, "team");
  expect(grid.sorting).toEqual([{ id: "age", desc: true }]);
});

test("a column sorts when it asks for it, also inside a group or through defaultColumn, unless withSorting is false", () => {
  const canSort = (options: Partial<DataGridOptions<Person>>) =>
    gridOf(options)
      .grid.table.getAllLeafColumns()
      .filter((each) => each.getCanSort())
      .map(({ id }) => id);
  const everyColumn = { defaultColumn: { enableSorting: true } };
  expect(canSort({})).toEqual(["name", "age"]);
  expect(canSort({ columns: [column.group({ id: "all", columns })] })).toEqual(["name", "age"]);
  expect(canSort({ tableOptions: everyColumn })).toEqual(["name", "age", "team"]);
  expect(canSort({ withSorting: false })).toEqual([]);
  const undecided = [...columns.slice(0, 1), column.accessor("team", { enableSorting: undefined })];
  expect(canSort({ columns: undecided })).toEqual(["name"]);
});

test("the sorting that is held sorts at once when sorting is turned on, and not before", () => {
  const sorting = [{ id: "age", desc: false }];
  const { grid, give } = gridOf({ withSorting: false, sorting });
  expect(order(grid)).toBe("abc");
  give({ withSorting: true, sorting });
  flush();
  expect(order(grid)).toBe("bac");
});

test("the app holds the sorting while it gives one, and the grid holds it again after", () => {
  const onSortingChange = vi.fn();
  const { grid, give } = gridOf({ sorting: [], onSortingChange });
  press(grid, "age");
  expect(onSortingChange).toHaveBeenCalledTimes(1);
  expect(grid.sorting).toEqual([]);
  expect(order(grid)).toBe("abc");
  give({});
  flush();
  press(grid, "age");
  expect(onSortingChange).toHaveBeenCalledTimes(1);
  expect(order(grid)).toBe("cab");
});

test("an app that takes each change sorts the rows, also for two changes in one event", () => {
  const { grid } = mount(() => {
    const [sorting, setSorting] = createSignal<DataGridSorting>([]);
    const store = createDataGrid<Person>({
      data: people,
      columns,
      getRowId: ({ id }) => id,
      get sorting() {
        return sorting();
      },
      onSortingChange: setSorting,
    });
    return { grid: store };
  });
  grid.table.getColumn("name")?.toggleSorting(true);
  grid.table.getColumn("age")?.toggleSorting(false, true);
  flush();
  expect(grid.sorting).toEqual([
    { id: "name", desc: true },
    { id: "age", desc: false },
  ]);
  expect(order(grid)).toBe("cba");
});

test("Shift adds a column, up to the most columns, unless several are turned off", () => {
  const { grid } = gridOf();
  press(grid, "age");
  expect(press(grid, "name", true)).toBe("age down, name up");
  const most = gridOf({ maxMultiSortColCount: 1 }).grid;
  press(most, "age");
  expect(press(most, "name", true)).toBe("name up");
  const single = gridOf({ enableMultiSort: false }).grid;
  press(single, "age");
  expect(press(single, "name", true)).toBe("name up");
});

test("the options of the cycle change the first direction and the last step", () => {
  const always = gridOf({ enableSortingRemoval: false }).grid;
  expect(["name", "name", "name"].map((id) => press(always, id))).toEqual([
    "name up",
    "name down",
    "name up",
  ]);
  expect(press(gridOf({ sortDescFirst: true }).grid, "name")).toBe("name down");
  const own = [column.accessor("name", { enableSorting: true, sortDescFirst: false })];
  expect(press(gridOf({ sortDescFirst: true, columns: own }).grid, "name")).toBe("name up");
});

test("with manualSorting the state changes and the rows stay", () => {
  const { grid } = gridOf({ manualSorting: true });
  expect(press(grid, "age")).toBe("age down");
  expect(order(grid)).toBe("abc");
});

test("a column sorts by the function it names, or by one of the app", () => {
  const by = (sortFn: "text" | "textCaseSensitive" | (() => number)) => {
    const { grid } = gridOf({
      columns: [column.accessor("name", { enableSorting: true, sortFn })],
      sorting: [{ id: "name", desc: false }],
    });
    return order(grid);
  };
  expect(by("text")).toBe("abc");
  expect(by("textCaseSensitive")).toBe("acb");
  expect(by(() => 0)).toBe("abc");
});

test("an edit of the sorted value moves its row, for an array and for a store", () => {
  const { grid, setData } = gridOf({ sorting: [{ id: "age", desc: false }] });
  expect(order(grid)).toBe("bac");
  setData((all) => all.map((each) => (each.id === "b" ? { ...each, age: 99 } : each)));
  flush();
  expect(order(grid)).toBe("acb");

  const { held, setHeld } = mount(() => {
    const [records, setRecords] = createStore(people.map((each) => ({ ...each })));
    const store = createDataGrid<Person>({
      data: records,
      columns,
      getRowId: ({ id }) => id,
      sorting: [{ id: "age", desc: false }],
    });
    return { held: store, setHeld: setRecords };
  });
  setHeld((records) => {
    const second = records[1];
    if (second) second.age = 99;
  });
  flush();
  expect(order(held)).toBe("acb");
});

test("a change of another state that the app holds does not sort again", () => {
  const { grid, pick } = mount(() => {
    const [rowSelection, setRowSelection] = createSignal<Record<string, true>>({});
    const tableOptions = {
      get state() {
        return { rowSelection: rowSelection() };
      },
    };
    const sorting = [{ id: "age", desc: false }];
    const grid = createDataGrid<Person>({ data: people, columns, sorting, tableOptions });
    return { grid, pick: setRowSelection };
  });
  const { rows } = grid.table.getRowModel();
  pick({ 1: true });
  flush();
  expect(grid.table.getSelectedRowModel().rows).toHaveLength(1);
  expect(grid.table.getRowModel().rows).toBe(rows);
});

test("columns read again as the same array keep the rows", () => {
  const { grid, change } = mount(() => {
    const [version, setVersion] = createSignal(0);
    const read = () => (version() < 0 ? [] : columns);
    return { grid: createDataGrid<Person>({ data: people, columns: read }), change: setVersion };
  });
  const [first] = grid.table.getRowModel().rows;
  change(1);
  flush();
  expect(grid.table.getRowModel().rows[0]).toBe(first);
});

test("new records keep the sorting, unless the app asks for a reset", async () => {
  const after = (tableOptions: DataGridOptions<Person>["tableOptions"]) => {
    const { grid, setData } = gridOf({ tableOptions });
    press(grid, "age");
    setData((all) => all.slice(1));
    return grid;
  };
  const kept = after({});
  const reset = after({ autoResetSorting: true });
  await expect
    .poll(() => {
      flush();
      return reset.sorting;
    })
    .toEqual([]);
  expect(kept.sorting).toEqual([{ id: "age", desc: true }]);
});

test("a sorting in a store of the app sorts the rows as it is written in place", () => {
  const { grid, write } = mount(() => {
    const [sorting, setSorting] = createStore<DataGridSorting>([{ id: "age", desc: false }]);
    const getRowId = ({ id }: Person) => id;
    return {
      grid: createDataGrid<Person>({ data: people, columns, getRowId, sorting }),
      write: setSorting,
    };
  });
  expect(order(grid)).toBe("bac");
  write((sorting) => {
    const [first] = sorting;
    if (first) first.desc = true;
  });
  flush();
  expect([order(grid), grid.sorting]).toEqual(["cab", [{ id: "age", desc: true }]]);
});
