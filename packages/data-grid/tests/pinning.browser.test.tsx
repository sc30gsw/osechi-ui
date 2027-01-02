import { DirectionProvider } from "@osechi/core";
import { createSignal, flush, merge } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { autosizeColumns } from "#/src/autosize-columns.ts";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type { DataGridOptions, DataGridProps, DataGridStore } from "#/src/index.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

await builtStylesheetLoaded();

type Person = { id: string; name: string; age: number; city: string; country: string };

const column = createDataGridColumnHelper<Person>();
const columns = column.columns([
  column.accessor("name", { header: "Name", size: 120 }),
  column.accessor("age", { header: "Age", size: 100 }),
  column.accessor("city", {
    header: "City",
    size: 200,
    cell: ({ getValue }) => <button type="button">{getValue()}</button>,
  }),
  column.accessor("country", { header: "Country", size: 150 }),
]);
const people: readonly Person[] = Array.from({ length: 20 }, (_, index) => ({
  id: `p${index}`,
  name: `Name ${index}`,
  age: index,
  city: `City ${index}`,
  country: `Country ${index}`,
}));

function renderGrid(
  options: Partial<DataGridOptions<Person>> = {},
  props: Omit<DataGridProps<Person>, "store"> = {},
  dir: "ltr" | "rtl" = "ltr",
) {
  const [given, give] = createSignal(options);
  let store!: DataGridStore<Person>;
  const view = drawn(() => {
    const Grid = () => {
      const own = { data: people, columns, getRowId: ({ id }: Person) => id };
      store = createDataGrid<Person>(merge(own, given) as DataGridOptions<Person>);
      return <DataGrid<Person> store={store} {...props} />;
    };
    return (
      <DirectionProvider initialDirection={dir} detectDirection={false}>
        <div dir={dir}>
          <Grid />
        </div>
      </DirectionProvider>
    );
  }, 330);
  const one = <E extends Element = HTMLElement>(selector: string) => {
    const found = view.host.querySelector<E>(selector);
    if (!found) throw new Error(`Nothing on the page matches ${selector}.`);
    return found;
  };
  const root = one(".osechi-DataGrid-root");
  return {
    ...view,
    give,
    one,
    root,
    store,
    viewport: one("[data-scrollarea-viewport]"),
    cellOf: (row: string, id: string) => one(`[data-row-id="${row}"] [data-column-id="${id}"]`),
    headerOf: (id: string) => one(`th[data-column-id="${id}"]`),
  };
}

const box = (element: Element) => element.getBoundingClientRect();
const texts = (cells: readonly Element[]) => cells.map(({ textContent }) => textContent);

const both: Partial<DataGridOptions<Person>> = {
  columnPinning: { start: ["name"], end: ["country"] },
};

test("columns and rows can be pinned once an option asks for it, unless it says no", () => {
  const { give, store } = renderGrid();
  const can = (options: Partial<DataGridOptions<Person>>) => {
    give(options);
    flush();
    const { table } = store;
    return [
      store.withColumnPinning,
      table.getColumn("name")?.getCanPin(),
      store.withRowPinning,
      table.getRow("p0").getCanPin(),
    ];
  };
  expect(can({})).toEqual([false, false, false, false]);
  expect(can(both)).toEqual([true, true, false, false]);
  expect(can({ onColumnPinningChange: () => {} })).toEqual([true, true, false, false]);
  expect(can({ ...both, withColumnPinning: false })).toEqual([false, false, false, false]);
  expect(can({ rowPinning: { top: [], bottom: [] } })).toEqual([false, false, true, true]);
  expect(can({ onRowPinningChange: () => {} })).toEqual([false, false, true, true]);
  expect(can({ enableRowPinning: ({ id }) => id !== "p0" })).toEqual([false, false, true, false]);
  expect(can({ withRowPinning: true, enableRowPinning: false })).toEqual([
    false,
    false,
    true,
    false,
  ]);
});

test.each(["ltr", "rtl"] as const)("pinned columns stay at their side in %s", async (dir) => {
  const { all, cellOf, headerOf, root, viewport } = renderGrid(both, {}, dir);
  expect(texts(all("th"))).toEqual(["Name", "Age", "City", "Country"]);
  const places = () =>
    ["name", "country"].map((id) => [box(headerOf(id)).left, box(cellOf("p1", id)).left]);
  const view = box(viewport);
  const [name, country] = places();
  const atRest = dir === "ltr" ? view.left : view.right - 120;
  expect(name).toEqual([atRest, atRest]);
  expect(country?.[0]).toBe(dir === "ltr" ? view.right - 150 : view.left);
  await vi.waitFor(() => {
    flush();
    expect(root).toHaveAttribute("data-overflow-end");
  });
  expect(root).not.toHaveAttribute("data-overflow-start");
  const before = box(cellOf("p1", "city")).left;
  viewport.scrollLeft = dir === "ltr" ? 90 : -90;
  await vi.waitFor(() => {
    flush();
    expect(root).toHaveAttribute("data-overflow-start");
  });
  expect(places()).toEqual([name, country]);
  expect(Math.abs(box(cellOf("p1", "city")).left - before)).toBe(90);
  viewport.scrollLeft = dir === "ltr" ? 9999 : -9999;
  await vi.waitFor(() => {
    flush();
    expect(root).not.toHaveAttribute("data-overflow-end");
  });
});

test("several columns of a side stand beside each other, and only the last one has the edge", () => {
  const { cellOf, viewport } = renderGrid({ columnPinning: { start: ["age", "name"], end: [] } });
  viewport.scrollLeft = 200;
  const start = box(viewport).left;
  expect(box(cellOf("p0", "age")).left).toBe(start);
  expect(box(cellOf("p0", "name")).left).toBe(start + 100);
  expect(cellOf("p0", "age")).not.toHaveAttribute("data-pinned-edge");
  expect(cellOf("p0", "name")).toHaveAttribute("data-pinned-edge");
  expect(cellOf("p0", "city")).not.toHaveAttribute("data-pinned");
});

test("a header over pinned columns stays with them, and one over both kinds is split", () => {
  const grouped = [
    column.group({ id: "who", header: "Who", columns: columns.slice(0, 2) }),
    ...columns.slice(2),
  ];
  const { give, headerOf, all } = renderGrid({
    columns: grouped,
    columnPinning: { start: ["name", "age"], end: [] },
  });
  const groups = () =>
    all("th[data-header-group]").map((header) => [
      header.getAttribute("colspan"),
      header.getAttribute("data-pinned"),
    ]);
  expect(groups()).toEqual([["2", "start"]]);
  expect(headerOf("age")).toHaveAttribute("data-pinned-edge");
  give({ columns: grouped, columnPinning: { start: ["name"], end: [] } });
  flush();
  expect(groups()).toEqual([
    ["1", "start"],
    ["1", null],
  ]);
});

test("the boxes and the row numbers stay before the pinned columns, whatever is pinned", () => {
  const onColumnPinningChange = vi.fn();
  const { all, give, store } = renderGrid({
    withColumnPinning: true,
    withRowSelection: true,
    withRowNumbers: true,
  });
  const order = () => all("tbody tr:first-child td").map((cell) => cell.dataset["columnId"]);
  const pinnedOnes = () => all("tbody tr:first-child td[data-pinned]").length;
  expect([order()[0], order()[1], pinnedOnes()]).toEqual(["__select__", "__rowNumber__", 2]);
  store.table.getColumn("city")?.pin("start");
  flush();
  expect(order().slice(0, 3)).toEqual(["__select__", "__rowNumber__", "city"]);
  expect(store.columnPinning).toEqual({ start: ["__select__", "__rowNumber__", "city"], end: [] });
  const columnPinning = { start: ["city"], end: ["__select__"] };
  give({ withRowSelection: true, columnPinning, onColumnPinningChange });
  flush();
  expect(order().slice(0, 2)).toEqual(["__select__", "city"]);
  store.table.getColumn("city")?.pin(false);
  flush();
  expect(order().slice(0, 2)).toEqual(["__select__", "city"]);
  const [change] = onColumnPinningChange.mock.calls[0] ?? [];
  expect(change({ start: ["city"], end: [] })).toEqual({ start: [], end: [] });
});

test("the header stays over the rows while they scroll, as far down as the offset says", () => {
  const rows = { height: 200, stickyHeader: true };
  const plain = renderGrid({}, { height: 200 });
  const sticky = renderGrid({}, rows);
  const lower = renderGrid({}, { ...rows, stickyHeaderOffset: 16 });
  const top = ({ headerOf, viewport }: typeof sticky) => {
    viewport.scrollTop = 120;
    return box(headerOf("name")).top - box(viewport).top;
  };
  expect([plain, sticky, lower].map(top)).toEqual([-120, 0, 16]);
});

test("pinned rows stay over and under the others, whichever page shows", async () => {
  const { all, one, store, viewport } = renderGrid(
    { rowPinning: { top: ["p7"], bottom: ["p3", "p1"] }, pageSize: 6, withRowNumbers: true },
    { height: 200, stickyHeader: true, striped: true },
  );
  const ids = () => all("tbody tr").map((row) => row.dataset["rowId"]);
  expect(ids()).toEqual(["p7", "p0", "p2", "p4", "p5", "p3", "p1"]);
  expect(all("tbody tr").map((row) => row.dataset["rowIndex"])).toEqual([
    "0",
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
  ]);
  const numbers = () => texts(all('td[data-utility="rowNumber"]'));
  expect(numbers()).toEqual(["", "1", "2", "3", "4", "", ""]);
  expect(all("tr[data-striped]").map((row) => row.dataset["rowId"])).toEqual(["p0", "p4"]);
  const header = box(one("thead")).height;
  await vi.waitFor(() => {
    flush();
    viewport.scrollTop = 20;
    expect(box(one('tbody[data-pinned="top"]')).top).toBeCloseTo(box(viewport).top + header, 0);
  });
  const gutter = parseFloat(getComputedStyle(viewport).paddingBottom);
  expect(gutter).toBeGreaterThan(0);
  expect(box(one('tbody[data-pinned="bottom"]')).bottom).toBeCloseTo(box(viewport).bottom, 0);
  store.table.nextPage();
  flush();
  expect(ids()).toEqual(["p7", "p6", "p8", "p9", "p10", "p11", "p3", "p1"]);
  expect(numbers()).toEqual(["", "5", "6", "7", "8", "9", "", ""]);
});

test("without keepPinnedRows a pinned row shows on its own page only", () => {
  const { all, store } = renderGrid({
    keepPinnedRows: false,
    pageSize: 3,
    rowPinning: { top: ["p1"], bottom: [] },
  });
  const pinnedRows = () => all("tr[data-pinned]").map((row) => row.dataset["rowId"]);
  expect(pinnedRows()).toEqual(["p1"]);
  store.table.nextPage();
  flush();
  expect(pinnedRows()).toEqual([]);
});

test("a pinned row of another page goes when the app stops keeping it", () => {
  const options = { pageSize: 3, rowPinning: { top: ["p7"], bottom: [] } };
  const { all, give } = renderGrid(options);
  const pinnedRows = () => all("tr[data-pinned]").map((row) => row.dataset["rowId"]);
  expect(pinnedRows()).toEqual(["p7"]);
  give({ ...options, keepPinnedRows: false });
  flush();
  expect(pinnedRows()).toEqual([]);
});

test("a range with Shift goes over the rows in the order on the page", () => {
  const { all, give, store } = renderGrid({
    rowPinning: { top: ["p7"], bottom: ["p2"] },
    withRowSelection: true,
  });
  const press = (row: string, shiftKey: boolean) => {
    const boxes = all<HTMLElement>(`[data-row-id="${row}"] input[type="checkbox"]`);
    boxes[0]?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, shiftKey }));
    flush();
    return Object.keys(store.rowSelection).toSorted();
  };
  press("p7", false);
  expect(press("p1", true)).toEqual(["p0", "p1", "p7"]);
  give({ withRowSelection: true });
  store.table.resetRowSelection(true);
  flush();
  press("p1", false);
  expect(press("p3", true)).toEqual(["p1", "p2", "p3"]);
});

test.each([
  {
    name: "passes over a pinned row that is not drawn",
    given: { keepPinnedRows: false, pageSize: 3, rowPinning: { top: ["p1", "p7"], bottom: [] } },
    page: 0,
    pressed: ["p1", "p0"],
  },
  {
    name: "from a row kept from another page stays on the page",
    given: { pageSize: 6, rowPinning: { top: ["p3"], bottom: [] } },
    page: 1,
    pressed: ["p3", "p6"],
  },
] as const)("a range with Shift $name", ({ given, page, pressed: [first, last] }) => {
  const { one, store } = renderGrid({
    ...given,
    rowPinning: { top: [...given.rowPinning.top], bottom: [] },
    withRowSelection: true,
  });
  store.table.setPageIndex(page);
  flush();
  for (const [row, shiftKey] of [
    [first, false],
    [last, true],
  ] as const) {
    one(`[data-row-id="${row}"] input[type="checkbox"]`).dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, shiftKey }),
    );
    flush();
  }
  expect(Object.keys(store.rowSelection).toSorted()).toEqual([first, last].toSorted());
});

test.each([false, true])(
  "a long text in a pinned column moves no column under another with the auto layout, withColumnResizing %s",
  (withColumnResizing) => {
    const long = { id: "p1", name: "N".repeat(40), age: 1, city: "", country: "" };
    const { cellOf } = renderGrid(
      { columnPinning: { start: ["name", "age"], end: [] }, data: [long], withColumnResizing },
      { tableLayout: "auto" },
    );
    const [name, age] = [box(cellOf("p1", "name")), box(cellOf("p1", "age"))];
    expect(name.width).toBe(120);
    expect(age.left).toBeCloseTo(name.right, 0);
  },
);

test("autosizeColumns fits a pinned column that holds its width", () => {
  const long = { id: "p1", name: "N".repeat(40), age: 1, city: "", country: "" };
  const { root, store } = renderGrid(
    { columnPinning: { start: ["name"], end: [] }, data: [long] },
    { tableLayout: "auto" },
  );
  autosizeColumns(store.table, root);
  flush();
  expect(store.columnSizing["name"]).toBeGreaterThan(300);
});

test("autosizeColumns keeps the limit that the app gives the cells", () => {
  const long = { id: "p1", name: "N".repeat(40), age: 1, city: "", country: "" };
  const { root, store } = renderGrid(
    { data: [long] },
    { tableLayout: "auto", styles: { td: { "max-width": "200px" } } },
  );
  autosizeColumns(store.table, root);
  flush();
  expect(store.columnSizing["name"]).toBe(200);
});

test.each(["ltr", "rtl"] as const)(
  "the whole handle between two pinned columns takes the pointer in %s",
  (dir) => {
    const { headerOf } = renderGrid(
      { columnPinning: { start: ["name", "age"], end: [] }, withColumnResizing: true },
      {},
      dir,
    );
    const handle = headerOf("name").querySelector(
      '[role="separator"], .osechi-DataGrid-resizeHandle',
    );
    if (!handle) throw new Error("The header of the name has no handle.");
    const { bottom, left, right, top } = box(handle);
    const at = (x: number) => document.elementFromPoint(x, (top + bottom) / 2);
    expect([left + 1, right - 1].map((x) => handle.contains(at(x)))).toEqual([true, true]);
  },
);

test("pinned columns keep their width where the content sets the others, so none covers another", () => {
  const { cellOf, viewport } = renderGrid(
    { columnPinning: { start: ["name", "age"], end: [] } },
    { tableLayout: "auto" },
  );
  viewport.scrollLeft = 80;
  const [name, age] = [box(cellOf("p1", "name")), box(cellOf("p1", "age"))];
  expect([name.width, age.width]).toEqual([120, 100]);
  expect(age.left).toBeCloseTo(name.right, 0);
});

test("the scrollbars stay over the pinned parts", async () => {
  const { root, viewport } = renderGrid(
    { ...both, rowPinning: { top: [], bottom: ["p1"] } },
    { height: 200, scrollAreaProps: { type: "always" } },
  );
  const { bottom, left, right, top } = box(viewport);
  const isPinned = (x: number, y: number) =>
    root.ownerDocument.elementFromPoint(x, y)?.closest("[data-pinned]") !== null;
  await expect
    .poll(() => {
      flush();
      return [
        isPinned(left + 40, bottom - 20),
        isPinned(left + 40, bottom - 3),
        isPinned(right - 3, top + 60),
      ];
    })
    .toEqual([true, false, false]);
});

test("a row pinned by the grid moves, and the app that holds the rows is asked", () => {
  const onRowPinningChange = vi.fn();
  const { all, give, store } = renderGrid({ withRowPinning: true });
  const first = () => all("tbody tr")[0]?.dataset["rowId"];
  store.table.getRow("p2").pin("top");
  flush();
  expect([first(), store.rowPinning]).toEqual(["p2", { top: ["p2"], bottom: [] }]);
  give({ rowPinning: { top: [], bottom: [] }, onRowPinningChange });
  flush();
  store.table.getRow("p3").pin("top");
  flush();
  expect(first()).toBe("p0");
  expect(onRowPinningChange).toHaveBeenCalledOnce();
});

test("the arrow keys go through the pinned rows and the others in the order on the page", async () => {
  const { all, one } = renderGrid({ rowPinning: { top: ["p2"], bottom: ["p1"] }, pageSize: 3 });
  one<HTMLElement>('[data-row-id="p2"]').focus();
  const visited: (string | undefined)[] = [];
  for (const _ of all("tbody tr").slice(1)) {
    await userEvent.keyboard("{ArrowDown}");
    visited.push((document.activeElement as HTMLElement | null)?.dataset["rowId"]);
  }
  expect(visited).toEqual(["p0", "p1"]);
});

test("a control that gets the focus comes out from under the pinned parts", async () => {
  const { cellOf, headerOf, one, viewport } = renderGrid(
    { columnPinning: { start: ["name"], end: [] }, rowPinning: { top: ["p9"], bottom: ["p8"] } },
    { height: 240, stickyHeader: true },
  );
  await vi.waitFor(() => {
    flush();
    expect(one("table").style.getPropertyValue("--data-grid-bottom-height")).not.toBe("0px");
  });
  viewport.scrollTo({ left: 160, top: 100 });
  cellOf("p3", "city").querySelector("button")?.focus();
  await userEvent.tab({ shift: true });
  const button = box(document.activeElement as Element);
  expect(document.activeElement?.textContent).toBe("City 2");
  expect(button.top).toBeGreaterThanOrEqual(box(one('tbody[data-pinned="top"]')).bottom);
  expect(box(cellOf("p2", "city")).left).toBeGreaterThanOrEqual(box(headerOf("name")).right);
});

test("a pinned cell covers what scrolls under it, in the colour of its row", () => {
  const { cellOf } = renderGrid(
    { ...both, rowSelection: { p1: true } },
    { striped: "even", stripedColor: "rgb(1 2 3 / 0.5)" },
  );
  const look = (row: string, id: string) => {
    const { backgroundColor, backgroundImage } = getComputedStyle(cellOf(row, id));
    return { backgroundColor, backgroundImage };
  };
  const plain = look("p0", "name");
  expect(plain.backgroundColor).not.toMatch(/transparent|, 0\)|\/ 0/);
  expect(look("p3", "name").backgroundColor).toBe(plain.backgroundColor);
  expect(look("p3", "name").backgroundImage).toContain("rgba(1, 2, 3, 0.5)");
  expect(look("p1", "name").backgroundImage).not.toBe(plain.backgroundImage);
  expect(look("p0", "city").backgroundImage).toBe("none");
});
