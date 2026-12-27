import { render } from "@solidjs/web";
import { createSignal, createStore, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type { DataGridProps } from "#/src/index.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";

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

let leave: (() => void) | undefined;
afterEach(() => leave?.());

function drawn(props: () => DataGridProps<Person>, width = 600) {
  const host = document.createElement("div");
  host.style.width = `${width}px`;
  document.body.append(host);
  const dispose = render(() => <DataGrid<Person> {...props()} />, host);
  flush();
  leave = () => {
    dispose();
    host.remove();
    leave = undefined;
  };
  const all = <Of extends Element = HTMLElement>(selector: string) => [
    ...host.querySelectorAll<Of>(selector),
  ];
  return { all, host };
}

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
  expect(group?.scope).toBe("colgroup");
  expect(all("[data-placeholder]")).toHaveLength(1);
});

test("the grid's own row attributes and a row's own ones stand together", () => {
  const { all } = drawn(() =>
    given({
      striped: "even",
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
  expect(first).toHaveStyle({ color: "rgb(1, 2, 3)" });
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
