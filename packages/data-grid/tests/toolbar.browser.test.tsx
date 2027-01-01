import type { JSX } from "@solidjs/web";
import { createSignal, flush, merge, Show } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { page as browser, userEvent } from "vite-plus/test/browser";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type { DataGridOptions, DataGridProps, DataGridStore } from "#/src/index.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

await builtStylesheetLoaded();

type Item = { id: string; name: string };

const column = createDataGridColumnHelper<Item>();
const columns = column.columns([column.accessor("name", { header: "Name", size: 150 })]);
const items: readonly Item[] = ["Ada", "Bo", "Cyda"].map((name) => ({ id: name[0] ?? "", name }));

function gridOf(
  children: () => JSX.Element,
  options: Partial<DataGridOptions<Item>> = {},
  props: Partial<DataGridProps<Item>> = {},
) {
  const held: { store?: DataGridStore<Item> } = {};
  const page = drawn(() => {
    const defaults = { columns, data: items, getRowId: ({ id }: Item) => id };
    const store = createDataGrid<Item>(
      merge(defaults, { withGlobalFilter: true, withRowSelection: true }, options),
    );
    held.store = store;
    return (
      <DataGrid<Item> store={store} withScrollArea={false} {...props}>
        {children()}
      </DataGrid>
    );
  });
  const select = (...ids: string[]) => {
    held.store?.table.setRowSelection(Object.fromEntries(ids.map((id) => [id, true])));
    flush();
  };
  const names = () => page.all("tbody tr").map(({ dataset }) => dataset.rowId);
  const texts = (part: string) =>
    page.all(`.osechi-DataGrid-${part}`).map(({ textContent }) => textContent);
  return { ...page, names, select, texts };
}

const part = (name: string) => `.osechi-DataGrid-${name}`;

test("a toolbar stands over the rows with the search, and what is typed filters them", async () => {
  const typed = vi.fn();
  const { names, the } = gridOf(() => [
    <DataGrid.RowCount />,
    <DataGrid.Toolbar>
      <DataGrid.GlobalFilter placeholder="Find a name" textInputProps={{ onInput: typed }} />
    </DataGrid.Toolbar>,
  ]);
  expect([...the(part("frame")).children]).toEqual([
    the(part("toolbar")),
    the(part("scrollContainer")),
    the(part("rowCount")),
  ]);

  await userEvent.type(browser.getByRole("textbox", { name: "Find a name" }), "da");
  flush();

  expect(names()).toEqual(["A", "C"]);
  expect(typed).toHaveBeenCalledTimes(2);
  expect(the(part("rowCount")).textContent).toBe("2 of 3 rows");
});

test("a toolbar with no children holds the search only in a grid that searches", () => {
  const searching = gridOf(() => <DataGrid.Toolbar />);
  expect(searching.the(`${part("toolbar")} input`).getAttribute("aria-label")).toBe("Search...");
  const quiet = gridOf(() => <DataGrid.Toolbar />, { withGlobalFilter: false });
  expect(quiet.all(`${part("toolbar")} input`)).toEqual([]);
});

test("a toolbar whose child shows nothing yet holds no search", () => {
  const { all, select } = gridOf(() => (
    <DataGrid.Toolbar>
      <DataGrid.ClearSelection />
    </DataGrid.Toolbar>
  ));
  expect(all(`${part("toolbar")} input`)).toEqual([]);
  select("A");
  expect(all(`${part("toolbar")} button`)).toHaveLength(1);
});

test("the search shows what the app sets and what it holds", () => {
  const { host, the } = gridOf(() => <DataGrid.Toolbar />, {
    globalFilter: "bo",
    onGlobalFilterChange: () => {},
  });
  expect((the("input:not([type=checkbox])") as HTMLInputElement).value).toBe("bo");
  expect(host.querySelectorAll("tbody tr")).toHaveLength(1);
});

test("while rows are selected the bar takes the toolbar's place, and its button clears them", () => {
  const { all, select, texts, the } = gridOf(() => [
    <DataGrid.Toolbar />,
    <DataGrid.SelectionBar>
      <button type="button">Remove</button>
    </DataGrid.SelectionBar>,
  ]);
  const toolbar = the(part("toolbar"));
  expect(all(part("selectionBar"))).toEqual([]);
  expect(getComputedStyle(toolbar).display).toBe("flex");

  select("A", "C");
  expect(texts("selectionBarCount")).toEqual(["2 selected"]);
  expect(the(part("selectionBar")).textContent).toContain("Remove");
  expect(getComputedStyle(toolbar).display).toBe("none");

  the('[aria-label="Clear selection"]').click();
  flush();
  expect(all("tbody tr[data-selected]")).toEqual([]);
  expect(all(part("selectionBar"))).toEqual([]);
  expect(the(part("toolbar"))).toBe(toolbar);
  expect(getComputedStyle(toolbar).display).toBe("flex");
});

test("a range starts anew after the bar cleared the rows", () => {
  const { all, the } = gridOf(() => <DataGrid.SelectionBar />);
  const press = (id: string, shiftKey: boolean) => {
    the(`tr[data-row-id="${id}"] input`).dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, shiftKey }),
    );
    flush();
  };
  press("A", false);
  the('[aria-label="Clear selection"]').click();
  flush();
  press("C", true);
  expect(all("tbody tr[data-selected]").map(({ dataset }) => dataset.rowId)).toEqual(["C"]);
});

test("a floating bar stands under the grid and leaves the toolbar in it", () => {
  const { select, the } = gridOf(() => [<DataGrid.Toolbar />, <DataGrid.SelectionBar floating />]);
  select("A");
  const [frame, bar] = [the(part("frame")), the(part("selectionBar"))];
  expect(frame.contains(the("table"))).toBe(true);
  expect(frame.contains(bar)).toBe(false);
  expect(getComputedStyle(the(part("toolbar"))).display).toBe("flex");
  expect(bar.getBoundingClientRect().top).toBeGreaterThan(frame.getBoundingClientRect().bottom);
  const [root, card] = [the(part("root")), bar].map((each) => each.getBoundingClientRect());
  expect(card?.width).toBeLessThan((root?.width ?? 0) / 2);
  expect((card?.left ?? 0) + (card?.width ?? 0) / 2).toBeCloseTo(
    (root?.left ?? 0) + (root?.width ?? 0) / 2,
    0,
  );
});

test("a bar at the bottom of the window stays there and keeps room for all its lines", async () => {
  const { select, the } = gridOf(() => (
    <DataGrid.SelectionBar floating floatingPosition="viewport">
      <div style={{ width: "100%", height: "90px" }}>Move</div>
    </DataGrid.SelectionBar>
  ));
  const root = the(part("root"));
  const before = root.getBoundingClientRect().height;
  select("A");
  const bar = the(part("selectionBar")).getBoundingClientRect();
  expect(window.innerHeight - bar.bottom).toBeCloseTo(8, 0);
  expect(bar.height).toBeGreaterThan(90);
  await expect
    .poll(() => root.getBoundingClientRect().height - before)
    .toBeGreaterThanOrEqual(bar.height + 8);
});

test("a bar that starts to float leaves the scroll and the focus of the grid", () => {
  const [floats, setFloats] = createSignal(false);
  const { select, the } = gridOf(
    () => <DataGrid.SelectionBar floating={floats()} />,
    {},
    { height: 60 },
  );
  select("A");
  const box = the('tbody input[type="checkbox"]');
  box.focus();
  const scroller = the(part("scrollContainer"));
  scroller.scrollTop = 20;
  setFloats(true);
  flush();
  expect([document.activeElement, scroller.scrollTop]).toEqual([box, 20]);
  expect(the(part("frame")).contains(the(part("selectionBar")))).toBe(false);
  setFloats(false);
  flush();
  expect([document.activeElement, scroller.scrollTop]).toEqual([box, 20]);
  expect(the(part("frame")).firstElementChild).toBe(the(part("selectionBar")));
});

test("the room under the grid follows another bar that takes the place of the first", async () => {
  const [many, setMany] = createSignal(false);
  const barOf = (height: string) => (
    <DataGrid.SelectionBar floating floatingPosition="viewport">
      <div style={{ width: "100%", height }}>Move</div>
    </DataGrid.SelectionBar>
  );
  const { select, the } = gridOf(() => (
    <Show when={many()} fallback={barOf("40px")}>
      {barOf("120px")}
    </Show>
  ));
  select("A");
  const room = () =>
    the(part("root")).getBoundingClientRect().bottom -
    the(part("frame")).getBoundingClientRect().bottom;
  await expect.poll(room).toBeGreaterThan(50);
  setMany(true);
  flush();
  await expect.poll(room).toBeGreaterThan(130);
});

test.each([
  ["a bar", { bar: true, grid: false }],
  ["a grid", { bar: false, grid: true }],
])("%s with no look of its own needs no room under the grid", (_, unstyled) => {
  const { select, the } = gridOf(
    () => <DataGrid.SelectionBar floating floatingPosition="viewport" unstyled={unstyled.bar} />,
    {},
    { unstyled: unstyled.grid },
  );
  select("A");
  expect(the(part("root")).lastElementChild).toBe(the(part("selectionBar")));
});

test("a toolbar that comes later stands over the rows too", () => {
  const [on, setOn] = createSignal(false);
  const { the } = gridOf(() => [
    <DataGrid.RowCount />,
    <Show when={on()}>
      <DataGrid.Toolbar />
    </Show>,
  ]);
  const count = the(part("rowCount"));
  setOn(true);
  flush();
  expect(the(part("frame")).firstElementChild).toBe(the(part("toolbar")));
  expect(the(part("rowCount"))).toBe(count);
});

test("a bar in an element of the app stands where the app puts it", () => {
  const { select, the } = gridOf(() => (
    <section>
      <DataGrid.SelectionBar />
    </section>
  ));
  select("A");
  expect(the("section").contains(the(part("selectionBar")))).toBe(true);
});

test("a button of its own clears the selection and runs the app's handler", () => {
  const onClick = vi.fn();
  const { all, select, the } = gridOf(() => (
    <DataGrid.ClearSelection onClick={onClick}>None</DataGrid.ClearSelection>
  ));
  expect(all(part("clearSelection"))).toEqual([]);
  select("A", "B");
  const button = the(part("clearSelection"));
  expect(button.textContent).toBe("None");
  button.click();
  flush();
  expect(onClick).toHaveBeenCalledOnce();
  expect(all("tbody tr[data-selected]")).toEqual([]);
});

test("the labels of the grid name the search, the bar and the counts", () => {
  const labels = {
    globalFilterPlaceholder: "Suche",
    rowCountOne: "{count} Zeile",
    selectionBarClear: "Aufheben",
    selectionBarSelected: "{count} von {all}",
  };
  const { select, texts, the } = gridOf(
    () => [<DataGrid.Toolbar />, <DataGrid.SelectionBar />, <DataGrid.RowCount />],
    { data: items.slice(0, 1) },
    { labels },
  );
  select("A");
  expect(the("input[placeholder]").getAttribute("placeholder")).toBe("Suche");
  expect(texts("selectionBarCount")).toEqual(["1 von {all}"]);
  expect(the(`${part("selectionBarClose")}`).getAttribute("aria-label")).toBe("Aufheben");
  expect(texts("rowCount")).toEqual(["1 Zeile"]);
});

test("the grid styles its toolbar and its bar by their part names", () => {
  const { select, the } = gridOf(
    () => [<DataGrid.Toolbar />, <DataGrid.SelectionBar />],
    {},
    {
      classes: { toolbar: "mine", selectionBarCount: "counted" },
      styles: { selectionBar: { "padding-top": "20px" } },
    },
  );
  select("A");
  expect(the(part("toolbar")).classList).toContain("mine");
  expect(the(part("selectionBarCount")).classList).toContain("counted");
  expect(getComputedStyle(the(part("selectionBar"))).paddingTop).toBe("20px");
});
