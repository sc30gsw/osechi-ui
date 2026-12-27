import { render } from "@solidjs/web";
import {
  createEffect,
  createMemo,
  createSignal,
  createStore,
  flush,
  For,
  Loading,
  merge,
  untrack,
} from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type {
  DataGridColumnDef,
  DataGridOptions,
  DataGridRow,
  DataGridStore,
} from "#/src/index.ts";
import { mount, settleTasks } from "#/tests/support/harness.ts";

type Person = { id: string; name: string; age: number };

const column = createDataGridColumnHelper<Person>();
const columns = [column.accessor("name", { header: "Name" }), column.accessor("age", {})];

const people = (): Person[] => [
  { id: "a", name: "Ada", age: 36 },
  { id: "b", name: "Bo", age: 20 },
  { id: "c", name: "Cy", age: 28 },
];

const idOf = (person: Person) => person.id;

const shown = (grid: DataGridStore<Person>) =>
  grid.table.getRowModel().rows.map((row) => `${row.id}:${row.getValue<string>("name")}`);

function peopleGrid(options: Partial<DataGridOptions<Person>> = {}) {
  return mount(() => {
    const [data, setData] = createSignal(people());
    return { grid: createDataGrid(merge({ data, columns, getRowId: idOf }, options)), setData };
  });
}

const containers: HTMLElement[] = [];

function page(): HTMLElement {
  const container = document.createElement("div");
  document.body.append(container);
  containers.push(container);
  return container;
}

afterEach(() => {
  for (const container of containers.splice(0)) container.remove();
});

function drawnTable(
  options: Pick<DataGridOptions<Person>, "data"> & Partial<DataGridOptions<Person>>,
) {
  const drawn: string[] = [];
  const container = page();
  const grid = mount(() => {
    const store = createDataGrid({ columns, getRowId: idOf, ...options });
    render(
      () => (
        <table>
          <tbody>
            <For each={store.table.getRowModel().rows} keyed={(row) => row.id}>
              {(row) => (
                <tr>
                  <For each={row().getVisibleCells()} keyed={(cell) => cell.column.id}>
                    {(cell) => {
                      drawn.push(untrack(cell).id);
                      return <td>{String(cell().getValue())}</td>;
                    }}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      ),
      container,
    );
    return store;
  });
  const texts = () =>
    [...container.querySelectorAll("tr")].map((row) =>
      [...row.children].map((cell) => cell.textContent).join(" "),
    );
  return { container, drawn, grid, texts };
}

test("a table has every record in the order given, past the first ten", () => {
  const { grid } = peopleGrid({
    data: Array.from({ length: 25 }, (_, index) => ({ id: `${index}`, name: "Ada", age: index })),
  });

  expect(grid.table.getRowModel().rows.map((row) => row.id)).toEqual(
    Array.from({ length: 25 }, (_, index) => `${index}`),
  );
});

test("an edit of one record changes the text of its cell and draws no cell again", async () => {
  const [data, setData] = createSignal(people());
  const { container, drawn, texts } = drawnTable({ data });
  const cells = [...container.querySelectorAll("td")];
  expect(texts()).toEqual(["Ada 36", "Bo 20", "Cy 28"]);
  drawn.length = 0;
  const changes = new MutationObserver(() => undefined);
  changes.observe(container, { subtree: true, childList: true, characterData: true });

  setData((all) => all.map((person) => (person.id === "b" ? { ...person, age: 21 } : person)));
  flush();

  expect(texts()).toEqual(["Ada 36", "Bo 21", "Cy 28"]);
  expect(drawn).toEqual([]);
  expect([...container.querySelectorAll("td")]).toEqual(cells);
  expect(changes.takeRecords()).toHaveLength(1);
  changes.disconnect();
});

test("records of a store that change in place change the table", () => {
  const [store, setStore] = createStore({ people: people() });
  const { texts } = drawnTable({ data: () => store.people });

  setStore((draft) => {
    for (const person of draft.people) if (person.id === "c") person.name = "Cyd";
    draft.people.push({ id: "d", name: "Di", age: 50 });
  });
  flush();

  expect(texts()).toEqual(["Ada 36", "Bo 20", "Cyd 28", "Di 50"]);
});

test("a store of thousands of records changes one row for each write", () => {
  const [store, setStore] = createStore(
    Array.from({ length: 2500 }, (_, index) => ({ id: `${index}`, name: "Ada", age: index })),
  );
  const { grid } = peopleGrid({ data: store });
  const write = (at: number, name: string) => {
    const before = grid.table.getRowModel().rows;
    setStore((draft) => {
      const person = draft[at];
      if (person) person.name = name;
    });
    flush();
    return grid.table
      .getRowModel()
      .rows.filter((row, index) => row !== before[index])
      .map((row) => `${row.id}:${row.getValue<string>("name")}`);
  };

  expect(write(3, "Bo")).toEqual(["3:Bo"]);
  expect(write(2400, "Cy")).toEqual(["2400:Cy"]);
});

test("an array made from records of a store follows each record", () => {
  const [store, setStore] = createStore({ people: people() });
  const { texts } = drawnTable({ data: () => store.people.filter((person) => person.age > 20) });

  setStore((draft) => {
    for (const person of draft.people) if (person.id === "c") person.name = "Cyd";
  });
  flush();

  expect(texts()).toEqual(["Ada 36", "Cyd 28"]);
});

test("rows keep their object while their record keeps its object and its place", () => {
  const { grid, setData } = peopleGrid();
  const [ada, bo, cy] = grid.table.getRowModel().rows;

  setData((all) => all.map((person) => (person.id === "b" ? { ...person, age: 21 } : person)));
  flush();

  const after = grid.table.getRowModel().rows;
  expect(after[0]).toBe(ada);
  expect(after[1]).not.toBe(bo);
  expect(after[1]?.id).toBe("b");
  expect(after[2]).toBe(cy);
});

test("a row is a new object once the rows under it change, though its record stays", () => {
  const [data, setData] = createSignal(people());
  const [reports, setReports] = createSignal<Record<string, Person[]>>({});
  const grid = mount(() =>
    createDataGrid({
      data,
      columns,
      getRowId: idOf,
      tableOptions: { getSubRows: (person) => reports()[person.id] },
    }),
  );
  const [ada, bo] = grid.table.getRowModel().rows;

  setReports({ a: [{ id: "d", name: "Di", age: 50 }] });
  setData((all) => all.slice());
  flush();

  const after = grid.table.getRowModel().rows;
  expect(after[0]?.subRows.map((row) => row.id)).toEqual(["d"]);
  expect(after[0]).not.toBe(ada);
  expect(after[1]).toBe(bo);
});

test("a new array of columns shows its values at once, also under an id used before", () => {
  const [shownColumns, setColumns] = createSignal<readonly DataGridColumnDef<Person>[]>(columns);
  const { grid } = peopleGrid({ columns: shownColumns });
  expect(shown(grid)).toEqual(["a:Ada", "b:Bo", "c:Cy"]);

  setColumns([column.accessor((person) => person.name.toUpperCase(), { id: "name" })]);
  flush();

  expect(shown(grid)).toEqual(["a:ADA", "b:BO", "c:CY"]);
});

test("columns written as a getter that makes a new array keep the rows and the columns", () => {
  const { grid } = peopleGrid({
    get columns() {
      return [column.accessor("name", {})];
    },
  });
  const [row] = grid.table.getRowModel().rows;
  const [cell] = row?.getVisibleCells() ?? [];

  expect(grid.table.getRowModel().rows[0]).toBe(row);
  expect(grid.table.getColumn("name")).toBe(cell?.column);
});

test("the functions and the default column that an app gives anew take effect with the same records", () => {
  const [changed, setChanged] = createSignal(false);
  const { grid } = peopleGrid({
    get getRowId() {
      return changed() ? (person: Person) => person.name : idOf;
    },
    tableOptions: {
      get defaultColumn() {
        return { size: changed() ? 50 : 100 };
      },
      get getSubRows() {
        return changed() ? ({ id }: Person) => (id === "a" ? people().slice(1) : []) : undefined;
      },
    },
  });
  const now = () => ({
    rows: grid.table.getRowModel().rows.map((row) => `${row.id}:${row.subRows.length}`),
    size: grid.table.getColumn("name")?.getSize(),
  });
  expect(now()).toEqual({ rows: ["a:0", "b:0", "c:0"], size: 100 });

  setChanged(true);
  flush();

  expect(now()).toEqual({ rows: ["Ada:2", "Bo:0", "Cy:0"], size: 50 });
});

test("a table read before a change keeps the rows it had", () => {
  const { grid, setData } = peopleGrid();
  const before = grid.table.getRowModel();

  setData((all) => all.map((person) => (person.id === "a" ? { ...person, name: "Ann" } : person)));
  flush();

  expect(grid.table.getRow("a").getValue("name")).toBe("Ann");
  expect(before.rowsById["a"]).toBe(before.rows[0]);
});

test("two toggles of a row in one event leave it as it was", () => {
  const { grid } = peopleGrid();
  const row = grid.table.getRow("a");

  row.toggleSelected();
  expect(row.getIsSelected()).toBe(true);
  row.toggleSelected();
  flush();

  expect(row.getIsSelected()).toBe(false);
});

test("a change of one row's selection tells only what reads that row", () => {
  const heard: string[] = [];
  const { grid } = peopleGrid();
  mount(() => {
    for (const id of ["a", "b"]) {
      const selected = createMemo(() => grid.table.getRow(id).getIsSelected());
      createEffect(selected, (now) => {
        heard.push(`${id}:${now}`);
      });
    }
  });
  heard.length = 0;

  grid.table.getRow("a").toggleSelected(true);
  flush();

  expect(heard).toEqual(["a:true"]);
});

test("the app holds a part of the state while it gives one, and the table goes on from its own when it stops", () => {
  const onRowSelectionChange = vi.fn();
  const [given, setGiven] = createSignal<Record<string, true> | undefined>({ b: true });
  const { grid } = peopleGrid({
    tableOptions: {
      get state() {
        const rowSelection = given();
        return rowSelection === undefined ? {} : { rowSelection };
      },
      onRowSelectionChange,
    },
  });
  const selected = () => Object.keys(grid.table.atoms.rowSelection.get());

  expect(selected()).toEqual(["b"]);
  grid.table.getRow("a").toggleSelected(true);
  flush();
  expect(onRowSelectionChange).toHaveBeenCalledTimes(1);
  expect(selected()).toEqual(["b"]);

  setGiven({ c: true });
  flush();
  expect(selected()).toEqual(["c"]);

  setGiven(undefined);
  flush();
  expect(selected()).toEqual([]);
});

test("the table starts from the initial state and its options follow the app", () => {
  const [enabled, setEnabled] = createSignal(true);
  const { grid } = peopleGrid({
    tableOptions: {
      initialState: { rowSelection: { c: true } },
      get enableRowSelection() {
        return enabled();
      },
    },
  });
  const row = grid.table.getRow("c");
  expect(row.getIsSelected()).toBe(true);
  expect(row.getCanSelect()).toBe(true);

  setEnabled(false);
  flush();

  expect(row.getCanSelect()).toBe(false);
});

test.each([1, 3])(
  "while %i changes of the records wait, a click finds the rows on the page and its selection stays",
  async (changes) => {
    const [data, setData] = createSignal(people());
    const loads: (() => void)[] = [];
    const pressed: DataGridRow<Person>[] = [];
    const container = page();
    const grid = mount(() => {
      const store = createDataGrid({ data, columns, getRowId: idOf });
      const total = createMemo(async () => {
        const count = data().length;
        if (loads.length > 0 || data()[0]?.name !== "Ada")
          await new Promise<void>((resolve) => loads.push(resolve));
        return count;
      });
      render(
        () => (
          <Loading fallback="loading">
            <p>{total()}</p>
            <For each={store.table.getRowModel().rows} keyed={(row) => row.id}>
              {(row) => <b onClick={() => pressed.push(row())}>{row().getValue<string>("name")}</b>}
            </For>
          </Loading>
        ),
        container,
      );
      return store;
    });
    await settleTasks();
    flush();
    const names = () => [...container.querySelectorAll("b")].map((name) => name.textContent);
    expect(names()).toEqual(["Ada", "Bo", "Cy"]);

    for (const _change of Array.from({ length: changes })) {
      setData((all) =>
        all.map((person) => (person.id === "a" ? { ...person, name: "Ann" } : person)),
      );
      flush();
    }
    expect(names()).toEqual(["Ada", "Bo", "Cy"]);
    container.querySelector("b")?.click();
    expect(pressed).toHaveLength(1);
    expect(pressed[0]).toBe(grid.table.getRow("a"));
    expect(grid.table.getRow("a").getValue("name")).toBe("Ada");
    const heldRows = grid.table.getRowModel().rows;
    expect(heldRows[0]).toBe(grid.table.getRow("a"));
    grid.table.setCellSelection([
      { anchorRowId: "b", anchorColumnId: "name", focusRowId: "b", focusColumnId: "name" },
    ]);
    await settleTasks();
    expect(grid.table.atoms.cellSelection.get()).toHaveLength(1);

    for (const load of loads.splice(0)) load();
    await settleTasks();
    flush();
    expect(names()).toEqual(["Ann", "Bo", "Cy"]);
    expect(grid.table.getRow("a")).toBe(grid.table.getRowModel().rows[0]);
  },
);

test("a change of the selection that the app holds reads no value of another row again", () => {
  const [selected, setSelected] = createSignal<Record<string, true>>({});
  const reads = vi.fn();
  const container = page();
  mount(() => {
    const { table } = createDataGrid({
      data: people(),
      columns,
      getRowId: idOf,
      get tableOptions() {
        return { state: { rowSelection: selected() } };
      },
    });
    const valueOf = (row: DataGridRow<Person>) => {
      reads(row.id);
      return row.getValue<string>("name");
    };
    render(
      () => (
        <For each={table.getRowModel().rows} keyed={(row) => row.id}>
          {(row) => <b>{valueOf(row())}</b>}
        </For>
      ),
      container,
    );
  });
  flush();
  reads.mockClear();

  setSelected({ a: true });
  flush();

  expect(reads.mock.calls.flat().filter((id) => id !== "a")).toEqual([]);
});

test("options given as getters that read signals raise no diagnostic when the records change", () => {
  const [selected, setSelected] = createSignal<Record<string, true>>({ a: true });
  const { grid, setData } = peopleGrid({
    get tableOptions() {
      return { autoResetPageIndex: true, state: { rowSelection: selected() } };
    },
  });

  setData((all) => [...all]);
  flush();
  setSelected({ b: true });
  flush();

  expect(grid.table.getRow("b").getIsSelected()).toBe(true);
});

test("a row's table refuses options, which would no longer follow the grid's", () => {
  const { grid } = peopleGrid();

  expect(() => grid.table.getRow("a").table.setOptions((options) => options)).toThrow(
    "tableOptions",
  );
});

test("a subscriber of a part of the state hears each change until it leaves", () => {
  const { grid } = peopleGrid();
  const heard: string[][] = [];
  const subscription = grid.table.atoms.rowSelection.subscribe((selection) => {
    heard.push(Object.keys(selection));
  });

  grid.table.getRow("a").toggleSelected(true);
  flush();
  subscription.unsubscribe();
  grid.table.getRow("b").toggleSelected(true);
  flush();

  expect(heard).toEqual([["a"]]);
});

test.each([
  { name: "sorting", start: [{ id: "age", desc: true }], options: { autoResetSorting: true } },
  { name: "expanded", start: { a: true as const }, options: { autoResetExpanded: true } },
  {
    name: "pagination",
    start: { pageIndex: 2, pageSize: 1 },
    options: { autoResetPageIndex: true },
  },
] as const)(
  "$name goes back to its start when the records change, only where the app asks",
  async (part) => {
    const changed = async (tableOptions: DataGridOptions<Person>["tableOptions"]) => {
      const { grid, setData } = peopleGrid({ tableOptions });
      const { table } = grid;
      table.setSorting([{ id: "age", desc: true }]);
      table.setExpanded({ a: true });
      table.setPagination({ pageIndex: 2, pageSize: 1 });
      table.getRowModel();
      flush();
      setData((all) => all.slice(1));
      flush();
      table.getRowModel();
      await settleTasks();
      flush();
      return table.atoms[part.name].get();
    };

    expect(await changed({})).toEqual(part.start);
    expect(await changed(part.options)).not.toEqual(part.start);
  },
);
