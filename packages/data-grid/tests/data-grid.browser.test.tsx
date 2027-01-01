import { createSignal, createStore, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type { DataGridProps } from "#/src/index.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn as drawnOnPage } from "#/tests/support/drawn.ts";
import { mount } from "#/tests/support/harness.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

await builtStylesheetLoaded();

type Person = { id: string; name: string; age: number };

const column = createDataGridColumnHelper<Person>();
const columns = column.columns([
  column.accessor("name", { header: "Name", size: 200 }),
  column.accessor("age", { header: "Age", size: 80, meta: { align: "end" } }),
]);

const people: readonly Person[] = [
  { id: "a", name: "Ada", age: 36 },
  { id: "b", name: "Bo", age: 20 },
  { id: "c", name: "Cy", age: 28 },
];

const drawn = (
  props: () => DataGridProps<Person>,
  width?: number,
  draw = (own: () => DataGridProps<Person>) => <DataGrid<Person> {...own()} />,
) => drawnOnPage(() => draw(props), width);

const texts = (cells: readonly Element[]) => cells.map(({ textContent }) => textContent);

const given = (props: DataGridProps<Person> = {}) => ({ data: people, columns, ...props });

test("a grid draws its records from data and columns", () => {
  const { all } = drawn(given);
  expect(texts(all("th"))).toEqual(["Name", "Age"]);
  expect(texts(all("td"))).toEqual(["Ada", "36", "Bo", "20", "Cy", "28"]);
});

test("a grid shows the store of createDataGrid, whose size it takes", () => {
  const [size, setSize] = createSignal<"xs" | "xl">("xs");
  const { all, host } = drawn(() => ({
    store: createDataGrid<Person>({
      data: people,
      columns,
      get size() {
        return size();
      },
    }),
  }));
  expect(host.firstElementChild).toHaveAttribute("data-size", "xs");
  expect(all("tbody tr")[1]?.getBoundingClientRect().height).toBe(28);
  setSize("xl");
  flush();
  expect(all("tbody tr")[1]?.getBoundingClientRect().height).toBe(52);
});

test("an edit of one field writes one cell and keeps every element", () => {
  const [data, setData] = createStore<Person[]>(people.map((person) => ({ ...person })));
  const { all } = drawn(() => ({ data, columns }));
  const before = all("td");
  const seen: MutationRecord[] = [];
  const observer = new MutationObserver((records) => seen.push(...records));
  observer.observe(all("table")[0] as Node, {
    childList: true,
    characterData: true,
    attributes: true,
    subtree: true,
  });
  setData((draft) => {
    const second = draft[1];
    if (second) second.name = "Bob";
  });
  flush();
  seen.push(...observer.takeRecords());
  observer.disconnect();
  expect(texts(all("td"))[2]).toBe("Bob");
  expect(all("td")).toEqual(before);
  expect(
    new Set(seen.map(({ target }) => target.parentElement?.closest("td") ?? target)).size,
  ).toBe(1);
});

test("a control in a cell keeps its element and its focus while its record changes", () => {
  const [data, setData] = createSignal(people);
  const template = vi.fn((cell: { getValue: () => string }) => <input value={cell.getValue()} />);
  const withInput = column.columns([
    column.accessor("name", { header: "Name", cell: template }),
    column.accessor("age", { header: () => <button>Age</button> }),
  ]);
  const { all } = drawn(() => ({ data: data(), columns: withInput }));
  const [input] = all<HTMLInputElement>("input");
  const [button] = all("th button");
  input?.focus();
  const change = (part: Partial<Person>) => {
    setData((before) => before.map((each) => (each.id === "a" ? { ...each, ...part } : each)));
    flush();
  };
  change({ age: 37 });
  expect(texts(all("td"))[1]).toBe("37");
  change({ name: "Ada L" });
  expect(all("input")[0]).toBe(input);
  expect(document.activeElement).toBe(input);
  expect(input?.value).toBe("Ada L");
  expect(all("th button")[0]).toBe(button);
  expect(template).toHaveBeenCalledTimes(3);
});

test("a control in a header keeps its element while another column is hidden", () => {
  const store = mount(() =>
    createDataGrid<Person>({
      data: people,
      columns: column.columns([
        column.accessor("name", { header: () => <input /> }),
        column.accessor("age", { header: "Age" }),
      ]),
    }),
  );
  const { all } = drawn(() => ({ store }));
  const [input] = all("th input");
  store.table.getColumn("age")?.toggleVisibility(false);
  flush();
  expect(all("th")).toHaveLength(1);
  expect(all("th input")[0]).toBe(input);
});

test("a control in a group's header keeps its element while the first column of the group is hidden", () => {
  const store = mount(() =>
    createDataGrid<Person>({
      data: people,
      columns: column.columns([
        column.group({ id: "person", header: () => <button type="button">Fold</button>, columns }),
      ]),
    }),
  );
  const { all } = drawn(() => ({ store }));
  const [button] = all("th button");
  store.table.getColumn("name")?.toggleVisibility(false);
  flush();
  expect(texts(all("th"))).toEqual(["Fold", "Age"]);
  expect(all("th button")[0]).toBe(button);
});

test("a group split by a column moved to the start has a header at each of its places", () => {
  const store = mount(() =>
    createDataGrid<Person>({
      data: people,
      columns: column.columns([
        column.accessor((person) => person.id, { id: "id", header: "Id" }),
        column.group({ id: "person", header: "Person", columns }),
      ]),
      tableOptions: { initialState: { columnPinning: { start: ["age"], end: [] } } },
    }),
  );
  const { all } = drawn(() => ({ store }));
  expect(texts(all("th"))).toEqual(["Person", "", "Person", "Age", "Id", "Name"]);
});

test("a column moved to the start takes its own width with it", () => {
  const { all } = drawn(() => ({
    store: createDataGrid<Person>({
      data: people,
      columns,
      tableOptions: { initialState: { columnPinning: { start: ["age"], end: [] } } },
    }),
  }));
  expect(texts(all("th"))).toEqual(["Age", "Name"]);
  expect(texts(all("tbody tr:first-child td"))).toEqual(["36", "Ada"]);
  expect(all("th")[0]?.getBoundingClientRect().width).toBe(80);
});

test("fixed columns take their sizes, and the last one the rest", () => {
  const { all } = drawn(given);
  const [name, age] = all("th").map((cell) => cell.getBoundingClientRect().width);
  expect(name).toBe(200);
  expect(age).toBeGreaterThan(300);
});

test("a grid narrower than its columns scrolls and keeps their sizes", () => {
  const { all } = drawn(given, 200);
  expect(all("table")[0]?.getBoundingClientRect().width).toBe(280);
  expect(all("th")[1]?.getBoundingClientRect().width).toBe(80);
});

test("a header over several columns names them, and a column beside it gets an empty cell", () => {
  const grouped = column.columns([
    column.accessor("id", { header: "Id" }),
    column.group({ id: "person", header: "Person", columns }),
  ]);
  const { all } = drawn(() => ({ data: people, columns: grouped }));
  const [above, below] = all("thead tr");
  expect(texts([...(above?.children ?? [])])).toEqual(["", "Person"]);
  expect(texts([...(below?.children ?? [])])).toEqual(["Id", "Name", "Age"]);
  const group = all<HTMLTableCellElement>("[data-header-group]")[0];
  expect(group?.colSpan).toBe(2);
  expect(group?.scope).toBe("col");
  expect(all("[data-placeholder]")).toHaveLength(1);
});

test("the grid's own row attributes and a row's own ones stand together", () => {
  const { all } = drawn(() =>
    given({
      striped: "even",
      styles: { tr: { "font-weight": "700" } },
      getRowProps: (row) => ({
        class: "mine",
        style: { color: "rgb(1, 2, 3)" },
        "data-row-id": "other",
        "data-age": row.original.age,
      }),
    }),
  );
  const [first, second] = all("tbody tr");
  expect(first).toHaveClass("mine", "osechi-DataGrid-tr");
  expect(first).toHaveStyle({ color: "rgb(1, 2, 3)", fontWeight: "700" });
  expect(first).toHaveAttribute("data-row-id", "0");
  expect(first).toHaveAttribute("data-age", "36");
  expect(first).not.toHaveAttribute("data-striped");
  expect(second).toHaveAttribute("data-striped");
});

test("a press calls the cell's handler, then the row's own, then the grid's", () => {
  const calls: string[] = [];
  const onRowDoubleClick = vi.fn();
  const { all } = drawn(() =>
    given({
      getRowProps: () => ({ onClick: () => calls.push("own") }),
      onCellClick: (cell) => calls.push(`cell ${cell.column.id}`),
      onRowClick: (row) => calls.push(`row ${row.original.id}`),
      onRowDoubleClick,
    }),
  );
  all("td")[3]?.click();
  expect(calls).toEqual(["cell age", "own", "row b"]);
  all("td")[3]?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  expect(onRowDoubleClick.mock.calls[0]?.[0].original.id).toBe("b");
});

test("a grid given no data shows its empty state", () => {
  const { all } = drawn(() => ({ columns, emptyState: "Nobody" }));
  expect(texts(all("tbody td"))).toEqual(["Nobody"]);
});

test("a grid given no columns draws no header", () => {
  const { all } = drawn(() => ({ data: people }));
  expect(all("th")).toHaveLength(0);
});

test("a grid with no rows shows its empty state in one cell over every column", () => {
  const [data, setData] = createSignal<readonly Person[]>([]);
  const emptyState = vi.fn(({ rowCount }: { rowCount: number }) => `${rowCount} people`);
  const { all } = drawn(() => ({ data: data(), columns, emptyState }));
  expect(texts(all("tbody td"))).toEqual(["0 people"]);
  expect(all<HTMLTableCellElement>("tbody td")[0]?.colSpan).toBe(2);
  setData(people);
  flush();
  expect(all("tbody tr")).toHaveLength(3);
  expect(emptyState).toHaveBeenCalledOnce();
});

test("the empty state is told how many rows the filters left, and whether one is on", () => {
  const [globalFilter, setGlobalFilter] = createSignal("nobody");
  const store = () =>
    createDataGrid<Person>({
      data: people,
      columns,
      get globalFilter() {
        return globalFilter();
      },
    });
  const told = vi.fn(() => "None");
  drawn(() => ({ store: store(), emptyState: told }));
  expect(told).toHaveBeenLastCalledWith(
    expect.objectContaining({ filteredRowCount: 0, isFiltered: true, rowCount: people.length }),
  );
  setGlobalFilter("");
  flush();
  expect(told).toHaveBeenCalledOnce();
});

test("an element given as the empty state is made once", () => {
  const made = vi.fn();
  const Nobody = () => {
    made();
    return <b>Nobody</b>;
  };
  const [data, setData] = createSignal<readonly Person[]>([]);
  const { all } = drawn(
    () => ({ columns }),
    600,
    (own) => <DataGrid<Person> {...own()} data={data()} emptyState={<Nobody />} />,
  );
  expect(texts(all("tbody b"))).toEqual(["Nobody"]);
  setData([]);
  flush();
  expect(made).toHaveBeenCalledOnce();
});

test("a grid with fixed props still takes typed records and columns", () => {
  const Striped = DataGrid.withProps({ striped: true });
  const { all } = drawn(given, 600, (own) => <Striped<Person> {...own()} columns={columns} />);
  expect(all("[data-striped]")).toHaveLength(2);
});

test("a wrapping cell breaks a word wider than its column", () => {
  const long = [{ id: "a", name: "Averyveryveryveryveryverylongword", age: 1 }];
  const narrow = column.columns([
    column.accessor("name", { header: "Name", size: 60 }),
    column.accessor("age", {}),
  ]);
  const { all } = drawn(() => ({ data: long, columns: narrow, textOverflow: "wrap" }));
  const [cell] = all("td");
  expect(cell?.scrollWidth).toBe(cell?.clientWidth);
});

test("a grid with a height scrolls inside it, in a ScrollArea or by the browser", () => {
  const [withScrollArea, setWithScrollArea] = createSignal(true);
  const { all } = drawn(() => given({ height: 60, withScrollArea: withScrollArea() }));
  const height = () => all(".osechi-DataGrid-scrollContainer")[0]?.getBoundingClientRect().height;
  expect(height()).toBe(60);
  expect(all(".osechi-ScrollArea-viewport")).toHaveLength(1);
  setWithScrollArea(false);
  flush();
  expect(height()).toBe(60);
  expect(all(".osechi-ScrollArea-viewport")).toHaveLength(0);
});

test("a wrapping cell keeps a short word whole beside a long text", () => {
  const status = [{ id: "a", name: "Processing", age: 1 }];
  const { all } = drawn(
    () => ({
      data: status,
      columns: column.columns([
        column.accessor("name", { header: "Status" }),
        column.accessor((person) => `${person.name} takes some days, `.repeat(8), {
          id: "note",
          header: "Note",
        }),
      ]),
      tableLayout: "auto",
      textOverflow: "wrap",
    }),
    300,
  );
  const [cell] = all("td");
  const words = document.createRange();
  if (cell) words.selectNodeContents(cell);
  expect(words.getClientRects()).toHaveLength(1);
});

test("classes, styles and unstyled reach the parts of a row of data", () => {
  const [unstyled, setUnstyled] = createSignal(false);
  const { all } = drawn(() =>
    given({
      classes: { td: "own-cell", tr: "own-row" },
      styles: { td: { color: "rgb(1, 2, 3)" }, tr: { color: "rgb(4, 5, 6)" } },
      unstyled: unstyled(),
    }),
  );
  const parts = () => [...all("tbody tr").slice(0, 1), ...all("tbody td").slice(0, 1)];
  const read = (property: "className" | "color") =>
    parts().map((part) =>
      property === "color" ? getComputedStyle(part).color : part.className.split(" "),
    );
  expect(read("color")).toEqual(["rgb(4, 5, 6)", "rgb(1, 2, 3)"]);
  expect(read("className")).toEqual([
    expect.arrayContaining(["osechi-DataGrid-tr", "own-row"]),
    expect.arrayContaining(["osechi-DataGrid-td", "own-cell"]),
  ]);
  const styled = parts().map((part) => part.classList.length);
  setUnstyled(true);
  flush();
  expect(read("color")).toEqual(["rgb(4, 5, 6)", "rgb(1, 2, 3)"]);
  for (const [index, part] of parts().entries()) {
    expect(part.classList.length).toBeLessThan(styled[index] ?? 0);
  }
});
