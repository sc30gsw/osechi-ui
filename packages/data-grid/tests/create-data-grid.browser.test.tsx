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
                  <For each={row().getAllCells()} keyed={(cell) => cell.column.id}>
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

test("a row keeps its object while the rows under it stay, and is a new one once they change", () => {
  type Leader = Person & { reports?: Person[] };
  const [ada, bo, cy] = people();
  if (!ada || !bo || !cy) throw new Error("there are three people.");
  const [reports, setReports] = createSignal<Person[]>([bo, cy]);
  const [data, setData] = createSignal<Leader[]>([ada]);
  const grid = mount(() =>
    createDataGrid<Leader>({
      data,
      columns: [{ accessorKey: "name" }],
      getRowId: (person) => person.id,
      tableOptions: { getSubRows: (person) => (person.id === "a" ? reports() : undefined) },
    }),
  );
  const rowOf = (next: Person[]) => {
    setReports(next);
    setData((all) => all.slice());
    flush();
    const [row] = grid.table.getRowModel().rows;
    return { row, ids: row?.subRows.map(({ original, depth }) => `${original.name} ${depth}`) };
  };

  const first = rowOf([bo, cy]);
  expect(first.ids).toEqual(["Bo 1", "Cy 1"]);
  expect(rowOf([bo, cy]).row).toBe(first.row);
  const renamed = rowOf([bo, { ...cy, name: "Cyd" }]);
  expect(renamed.ids).toEqual(["Bo 1", "Cyd 1"]);
  expect(renamed.row).not.toBe(first.row);
  const fewer = rowOf([bo]);
  expect(fewer.ids).toEqual(["Bo 1"]);
  expect(fewer.row).not.toBe(renamed.row);
});

test("a row that goes deeper with the row above it takes its new depth, though its record stays", () => {
  type Leader = Person & { reports?: Leader[] };
  const bo: Leader = { id: "b", name: "Bo", age: 20 };
  const ada: Leader = { id: "a", name: "Ada", age: 36, reports: [bo] };
  const [data, setData] = createSignal<Leader[]>([ada]);
  const grid = mount(() =>
    createDataGrid<Leader>({
      data,
      columns: [{ accessorKey: "name" }],
      getRowId: (person) => person.id,
      tableOptions: { getSubRows: ({ reports }) => reports },
    }),
  );
  const depths = () => grid.table.getRowModel().flatRows.map(({ id, depth }) => `${id} ${depth}`);
  expect(depths()).toEqual(["a 0", "b 1"]);
  setData([{ id: "x", name: "Xe", age: 50, reports: [ada] }]);
  flush();
  expect(depths()).toEqual(["x 0", "a 1", "b 2"]);
});

test("a row keeps its object while columns and sub-rows are read again and give the same", () => {
  const [width, setWidth] = createSignal(900);
  const grid = mount(() =>
    createDataGrid<Person>({
      data: people(),
      columns: () => (width() > 800 ? columns : columns.slice(1)),
      getRowId: idOf,
      get tableOptions() {
        return { getSubRows: () => undefined };
      },
    }),
  );
  const before = grid.table.getRowModel();
  const row = grid.table.getRow("a");
  setWidth(901);
  flush();
  expect(grid.table.options.columns).toBe(columns);
  expect(grid.table.getRow("a")).toBe(row);
  expect(grid.table.getRowModel()).toBe(before);
});

test("reset takes the selection away", () => {
  const { grid } = peopleGrid();
  grid.table.getRow("a").toggleSelected(true);
  flush();
  expect(grid.table.atoms.rowSelection.get()).toEqual({ a: true });
  grid.table.reset();
  flush();
  expect(grid.table.atoms.rowSelection.get()).toEqual({});
});

test("a subscriber may leave out next, and hears nothing when a change gives the same", () => {
  const { grid } = peopleGrid();
  const heard = vi.fn();
  grid.table.atoms.rowSelection.subscribe({ complete: () => {} });
  grid.table.baseAtoms.rowSelection.subscribe(heard);
  heard.mockClear();
  grid.table.setRowSelection((selected) => selected);
  flush();
  expect(heard).not.toHaveBeenCalled();
  grid.table.getRow("b").toggleSelected(true);
  flush();
  expect(heard).toHaveBeenCalledOnce();
});

test("a row is found by its id after its record changed", () => {
  const { grid, setData } = peopleGrid();
  grid.table.getRowModel();
  setData((all) => all.map((person) => (person.id === "b" ? { ...person, name: "Bob" } : person)));
  flush();
  expect(grid.table.getRow("b").original.name).toBe("Bob");
  expect(Object.keys(grid.table.getRowModel().rowsById)).toEqual(["a", "b", "c"]);
});

test("an array of plain records and a store's record follows the record of the store", () => {
  const [store, setStore] = createStore({ person: { id: "d", name: "Di", age: 50 } });
  const { texts } = drawnTable({ data: () => [...people().slice(0, 1), store.person] });
  expect(texts()).toEqual(["Ada 36", "Di 50"]);
  setStore((draft) => {
    draft.person.name = "Dee";
  });
  flush();
  expect(texts()).toEqual(["Ada 36", "Dee 50"]);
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
  const [cell] = row?.getAllCells() ?? [];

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
        return { meta: { label: changed() ? "After" : "Before" } };
      },
      get getSubRows() {
        return changed() ? ({ id }: Person) => (id === "a" ? people().slice(1) : []) : undefined;
      },
    },
  });
  const now = () => ({
    rows: grid.table.getRowModel().rows.map((row) => `${row.id}:${row.subRows.length}`),
    label: grid.table.getColumn("name")?.columnDef.meta?.label,
  });
  expect(now()).toEqual({ rows: ["a:0", "b:0", "c:0"], label: "Before" });

  setChanged(true);
  flush();

  expect(now()).toEqual({ rows: ["Ada:2", "Bo:0", "Cy:0"], label: "After" });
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
    grid.table.getRow("b").toggleSelected(true);
    await settleTasks();
    expect(grid.table.atoms.rowSelection.get()).toEqual({ b: true });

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
      return { state: { rowSelection: selected() } };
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

test("a subscriber hears nothing at first nor of a change to the same value, and may be an object", () => {
  const { grid } = peopleGrid();
  const heard: string[][] = [];
  grid.table.atoms.rowSelection.subscribe({
    next: (selection) => heard.push(Object.keys(selection)),
  });
  flush();
  expect(heard).toEqual([]);
  grid.table.setRowSelection((before) => before);
  flush();
  expect(heard).toEqual([]);
  grid.table.getRow("a").toggleSelected(true);
  flush();
  expect(heard).toEqual([["a"]]);
});
