import { OsechiProvider } from "@osechi/core";
import { createSignal, flush, merge } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type {
  DataGridOptions,
  DataGridProps,
  DataGridRowSelection,
  DataGridSize,
  DataGridStore,
} from "#/src/index.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";
import { selectFilterFn } from "#/src/select-filter-fn.ts";
import { settleTasks } from "#/tests/support/harness.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

await builtStylesheetLoaded();

type Item = { id: string; name: string; children?: readonly Item[] };

const column = createDataGridColumnHelper<Item>();
const columns = column.columns([
  column.accessor("name", { header: "Name", enableSorting: true, size: 150 }),
]);
const items: readonly Item[] = ["a", "b", "c", "d", "e", "f"].map((id) => ({
  id,
  name: id.toUpperCase(),
}));

function gridOf(
  options: Partial<DataGridOptions<Item>> = {},
  props: Partial<DataGridProps<Item>> = {},
) {
  const page = drawn(() => {
    const defaults = { columns, data: items, getRowId: ({ id }: Item) => id };
    const store = createDataGrid<Item>(merge(defaults, { withRowSelection: true }, options));
    return <DataGrid<Item> store={store} withScrollArea={false} {...props} />;
  });
  const row = (id: string) => page.the(`tr[data-row-id="${id}"]`);
  const inputOf = (within: string) => page.the(`${within} input`) as HTMLInputElement;
  const box = (id: string) => inputOf(`tr[data-row-id="${id}"]`);
  const all = () => inputOf("thead");
  const click = (target: HTMLElement, init: MouseEventInit = {}) => {
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
    flush();
  };
  const selected = () =>
    page
      .all("tbody tr[data-selected]")
      .map(({ dataset }) => dataset.rowId)
      .join("");
  const ticked = () =>
    page
      .all("tbody tr")
      .filter((each) => each.querySelector("input")?.checked)
      .map(({ dataset }) => dataset.rowId)
      .join("");
  return { ...page, allBox: all, box, click, row, selected, ticked };
}

function drawnStore(options: Partial<DataGridOptions<Item>>) {
  let store: DataGridStore<Item> | undefined;
  drawn(() => {
    const defaults = { columns, data: items, getRowId: ({ id }: Item) => id };
    store = createDataGrid<Item>(merge(defaults, options));
    return <DataGrid<Item> store={store} />;
  });
  if (store === undefined) throw new Error("the grid was not drawn.");
  return { store };
}

const shift = { shiftKey: true };

test("a press on the box of a row selects it, and the row and the box show it", () => {
  const { box, click, selected, ticked } = gridOf();
  click(box("b"));
  click(box("d"));
  expect([selected(), ticked()]).toEqual(["bd", "bd"]);
  click(box("b"));
  expect([selected(), ticked()]).toEqual(["d", "d"]);
});

test("the column of boxes shows when the app asks for it or holds the selection, unless it is turned off", () => {
  const boxes = (options: Partial<DataGridOptions<Item>>) =>
    gridOf({ withRowSelection: undefined, ...options }).all("tbody input").length;
  expect(boxes({})).toBe(0);
  expect(boxes({ withRowSelection: true })).toBe(6);
  expect(boxes({ rowSelection: {} })).toBe(6);
  expect(boxes({ onRowSelectionChange: () => undefined })).toBe(6);
  expect(boxes({ rowSelection: {}, withRowSelection: false })).toBe(0);
});

test("the box of the header selects every row, shows a dash for some, and takes every row away", () => {
  const { allBox, box, click, selected } = gridOf();
  const state = () => [allBox().checked, allBox().indeterminate];
  expect(state()).toEqual([false, false]);
  click(box("b"));
  expect(state()).toEqual([false, true]);
  click(allBox());
  expect([selected(), ...state()]).toEqual(["abcdef", true, false]);
  click(allBox());
  expect([selected(), ...state()]).toEqual(["", false, false]);
});

test("Shift gives every row from the last one pressed the new state of the box, and leaves the others", () => {
  const { allBox, box, click, selected } = gridOf();
  click(box("b"));
  click(box("d"), shift);
  expect(selected()).toBe("bcd");
  click(box("f"), shift);
  expect(selected()).toBe("bcdef");
  click(allBox());
  click(box("b"));
  expect(selected()).toBe("acdef");
  click(box("d"), shift);
  expect(selected()).toBe("aef");
});

test("a range with Shift starts at the row that was pressed without it, also after another range", () => {
  const { box, click, selected } = gridOf();
  click(box("c"));
  click(box("e"), shift);
  click(box("a"), shift);
  expect(selected()).toBe("abcde");
  click(box("e"), shift);
  expect(selected()).toBe("ab");
});

test("a range with Shift starts at the last selected row when none was pressed, and at the row itself when none is selected", () => {
  const { box, click, selected } = gridOf({
    tableOptions: { initialState: { rowSelection: { a: true, c: true } } },
  });
  click(box("e"), shift);
  expect(selected()).toBe("acde");
  const empty = gridOf();
  empty.click(empty.box("d"), shift);
  expect(empty.selected()).toBe("d");
});

test("a range with Shift starts at the selected row also where a filter keeps the rows over a match", () => {
  const { box, click, selected } = gridOf({
    columnFilters: [{ id: "name", value: ["A", "B", "C", "D"] }],
    columns: column.columns([
      column.accessor("name", { header: "Name", filterFn: selectFilterFn }),
    ]),
    filterFromLeafRows: true,
    tableOptions: { initialState: { rowSelection: { a: true } } },
  });
  click(box("d"), { shiftKey: true });
  expect(selected()).toBe("abcd");
});

test("a range with Shift takes the rows in the order they are shown, and passes over those that cannot be selected", () => {
  const { box, click, selected, the } = gridOf({ enableRowSelection: ({ id }) => id !== "d" });
  click(the("thead button"));
  click(the("thead button"));
  click(box("e"));
  click(box("b"), shift);
  expect(selected()).toBe("ecb");
  expect(box("d").disabled).toBe(true);
});

test("the box of every row leaves those that cannot be selected as they are", () => {
  const { allBox, click, selected, ticked } = gridOf({
    enableRowSelection: ({ id }) => id !== "a" && id !== "d",
    tableOptions: { initialState: { rowSelection: { a: true } } },
  });
  click(allBox());
  expect([selected(), ticked()]).toEqual(["abcef", "abcef"]);
  click(allBox());
  expect(selected()).toBe("a");
});

test("with enableMultiRowSelection false each row has a radio, one is selected and the header has no box", () => {
  const { all, box, click, selected } = gridOf({ enableMultiRowSelection: false });
  expect(all("tbody input").map((each) => each.getAttribute("type"))).toEqual(
    Array.from({ length: 6 }, () => "radio"),
  );
  expect(all("thead input")).toHaveLength(0);
  click(box("b"));
  click(box("e"), shift);
  expect(selected()).toBe("e");
  expect(box("b").checked).toBe(false);
});

test("a selection that the app holds moves only when the app takes the change", async () => {
  const onRowSelectionChange = vi.fn();
  const [rowSelection, setRowSelection] = createSignal<DataGridRowSelection>({ a: true });
  const { box, click, selected, ticked } = gridOf({
    onRowSelectionChange,
    get rowSelection() {
      return rowSelection();
    },
  });
  click(box("b"));
  await settleTasks();
  expect(onRowSelectionChange).toHaveBeenCalledTimes(1);
  expect([selected(), ticked()]).toEqual(["a", "a"]);
  setRowSelection({ c: true });
  flush();
  expect([selected(), ticked()]).toEqual(["c", "c"]);
});

test("a press on a box is no click on its row or its cell", () => {
  const [onRowClick, onCellClick] = [vi.fn(), vi.fn()];
  const { box, click, row, selected } = gridOf(
    {},
    { onCellClick, onRowClick, selectOnRowClick: true },
  );
  click(box("b"));
  expect([onRowClick, onCellClick].map((each) => each.mock.calls.length)).toEqual([0, 0]);
  expect(selected()).toBe("b");
  click(row("c"));
  expect(onRowClick).toHaveBeenCalledTimes(1);
});

test("selectOnRowClick selects the clicked row alone, adds with Ctrl or Command, and takes a range with Shift", () => {
  const { click, row, selected } = gridOf({}, { selectOnRowClick: true });
  click(row("b"));
  click(row("d"));
  expect(selected()).toBe("d");
  click(row("b"), { ctrlKey: true });
  click(row("f"), { metaKey: true });
  expect(selected()).toBe("bdf");
  click(row("d"), { ctrlKey: true });
  expect(selected()).toBe("bf");
  click(row("c"));
  click(row("e"), shift);
  expect(selected()).toBe("cde");
});

test("a click on a row tells the app one change", () => {
  const onRowSelectionChange = vi.fn();
  const { click, row } = gridOf(
    { onRowSelectionChange, rowSelection: { a: true } },
    { selectOnRowClick: true },
  );
  click(row("b"));
  expect(onRowSelectionChange.mock.calls).toEqual([[{ b: true }]]);
});

test("a click on a row does nothing to the selection without selectOnRowClick, without the boxes, or on a row that cannot be selected", () => {
  const after = (
    options: Partial<DataGridOptions<Item>>,
    props: Partial<DataGridProps<Item>> = { selectOnRowClick: true },
  ) => {
    const { click, row, selected } = gridOf(options, props);
    click(row("b"));
    return selected();
  };
  expect(after({})).toBe("b");
  expect(after({}, {})).toBe("");
  expect(after({ withRowSelection: false })).toBe("");
  expect(after({ enableRowSelection: false })).toBe("");
});

test("Space on a row with focus adds it and takes it away, and Shift with Space takes a range", async () => {
  const { row, selected } = gridOf({}, { selectOnRowClick: true });
  const press = async (id: string, keys: string) => {
    row(id).focus();
    await userEvent.keyboard(keys);
    flush();
    return selected();
  };
  expect(await press("b", " ")).toBe("b");
  expect(await press("e", " ")).toBe("be");
  expect(await press("e", " ")).toBe("b");
  expect(await press("b", " ")).toBe("");
  expect(await press("d", "{Shift>} {/Shift}")).toBe("bcd");
});

test("Space on the box of a row selects it once", async () => {
  const { box, selected } = gridOf({}, { selectOnRowClick: true });
  box("c").focus();
  await userEvent.keyboard(" ");
  flush();
  expect(selected()).toBe("c");
});

const family: readonly Item[] = [
  {
    id: "p",
    name: "P",
    children: [
      { id: "q", name: "Q" },
      { id: "r", name: "R" },
    ],
  },
  { id: "s", name: "S" },
];

const withChildren = {
  data: family,
  tableOptions: { getSubRows: ({ children }: Item) => children },
} as const;

test("a row takes its children with it unless enableSubRowSelection is false, and shows a dash when some are selected", () => {
  const [rowSelection, hold] = createSignal<DataGridRowSelection>({});
  const chosen = () => Object.keys(rowSelection()).toSorted().join("");
  const held = (props: Partial<DataGridOptions<Item>> = {}) =>
    gridOf(
      {
        ...withChildren,
        ...props,
        onRowSelectionChange: hold,
        get rowSelection() {
          return rowSelection();
        },
      },
      { selectOnRowClick: true },
    );
  const { box, click, row } = held();
  click(box("p"));
  expect(chosen()).toBe("pqr");
  click(row("s"));
  expect(chosen()).toBe("s");
  click(row("p"));
  expect(chosen()).toBe("pqr");
  hold({ q: true });
  flush();
  expect([box("p").checked, box("p").indeterminate]).toEqual([false, true]);
  const alone = held({ enableSubRowSelection: false });
  alone.click(alone.row("p"));
  expect(chosen()).toBe("p");
});

test("the row numbers count the rows as they are shown", () => {
  const { all, click, the } = gridOf({ withRowNumbers: true });
  const numbers = () => all("tbody .osechi-DataGrid-rowNumber").map((each) => each.textContent);
  expect(the("thead .osechi-DataGrid-rowNumber").textContent).toBe("#");
  expect(numbers()).toEqual(["1", "2", "3", "4", "5", "6"]);
  click(the("thead button"));
  click(the("thead button"));
  expect(numbers()).toEqual(["1", "2", "3", "4", "5", "6"]);
});

test("the columns of the grid stand before those of the app, under a group too, and do not sort", () => {
  const grouped = [column.group({ id: "all", header: "All", columns })];
  const { all } = gridOf({
    columns: grouped,
    tableOptions: { defaultColumn: { enableSorting: true } },
    withRowNumbers: true,
  });
  expect(all("tbody tr:first-child td").map(({ dataset }) => dataset.utility)).toEqual([
    "select",
    "rowNumber",
    undefined,
  ]);
  expect(all("thead input")).toHaveLength(1);
  expect(all("thead button").map(({ textContent }) => textContent)).toEqual(["Name"]);
});

test("the labels name the boxes and the header of the numbers", () => {
  const { allBox, box, the } = gridOf(
    { withRowNumbers: true },
    { labels: { rowNumber: "Nr", selectAll: "Alle" } },
  );
  expect(allBox().getAttribute("aria-label")).toBe("Alle");
  expect(box("a").getAttribute("aria-label")).toBe("Select row");
  expect(the("thead .osechi-DataGrid-rowNumber").textContent).toBe("Nr");
});

test("a press beside a box counts as far as selectionHitArea says", () => {
  const [area, setArea] = createSignal<number | undefined>(undefined);
  const { box } = gridOf(
    {},
    {
      size: "xl",
      get selectionHitArea() {
        return area();
      },
    },
  );
  const hits = (x: number, y: number) => {
    const { left, top } = box("b").getBoundingClientRect();
    return document.elementFromPoint(left + x, top + y) === box("b");
  };
  const around = () => [hits(5, -6), hits(-6, 5), hits(5, -10)];
  expect(around()).toEqual([true, true, false]);
  setArea(40);
  flush();
  expect([hits(5, -14), hits(5, -20)]).toEqual([true, false]);
  setArea(0);
  flush();
  expect(around()).toEqual([false, false, false]);
});

test("a row that takes no other beside it starts the next range itself, though it was pressed with Shift", () => {
  const { box, click, selected } = gridOf({ enableMultiRowSelection: ({ id }) => id !== "c" });
  click(box("a"));
  click(box("c"), shift);
  expect(selected()).toBe("c");
  click(box("e"), shift);
  expect(selected()).toBe("ce");
});

test("the boxes follow a rule for rows that reads a signal", () => {
  const [takesD, setTakesD] = createSignal(true);
  const { allBox, box } = gridOf({
    enableRowSelection: ({ id }) => id !== "d" || takesD(),
    tableOptions: {
      initialState: { rowSelection: { a: true, b: true, c: true, e: true, f: true } },
    },
  });
  const state = () => [box("d").disabled, allBox().checked, allBox().indeterminate];
  expect(state()).toEqual([false, false, true]);
  setTakesD(false);
  flush();
  expect(state()).toEqual([true, true, false]);
});

test("the rows of the table stay the same objects as the app's selection and the size change", () => {
  const [rowSelection, setRowSelection] = createSignal<DataGridRowSelection>({});
  const [size, setSize] = createSignal<DataGridSize>("sm");
  const { store } = drawnStore({
    get rowSelection() {
      return rowSelection();
    },
    get size() {
      return size();
    },
  });
  const before = store.table.getRowModel().rows;
  setRowSelection({ b: true });
  setSize("lg");
  flush();
  expect(store.rowSelection).toEqual({ b: true });
  const after = store.table.getRowModel().rows;
  expect(after.map((row, index) => row === before[index])).toEqual(after.map(() => true));
});

test("the column of boxes is as wide with tableLayout auto as with fixed", () => {
  const widths = (tableLayout: "auto" | "fixed") =>
    gridOf({ withRowNumbers: true }, { tableLayout })
      .all("thead th")
      .slice(0, 2)
      .map((each) => each.getBoundingClientRect().width);
  expect(widths("auto")).toEqual(widths("fixed"));
  expect(widths("auto")).toEqual([28, 36]);
});

test("a box pressed twice in a row runs no onRowDoubleClick", () => {
  const onRowDoubleClick = vi.fn();
  const { box, row } = gridOf({}, { onRowDoubleClick });
  const pressTwice = (target: HTMLElement) =>
    target.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  pressTwice(box("b"));
  expect(onRowDoubleClick).not.toHaveBeenCalled();
  pressTwice(row("b"));
  expect(onRowDoubleClick).toHaveBeenCalledTimes(1);
});

test("a held Space changes its row once", () => {
  const { row, selected } = gridOf({}, { selectOnRowClick: true });
  for (const repeat of [false, true, true, true]) {
    const event = new KeyboardEvent("keydown", {
      key: " ",
      repeat,
      bubbles: true,
      cancelable: true,
    });
    row("b").dispatchEvent(event);
    flush();
    expect(event.defaultPrevented).toBe(true);
  }
  expect(selected()).toBe("b");
});

test("the grid's own columns keep their widths without the library's look, and with no other column", () => {
  const hidden = { columnVisibility: { name: false } };
  const widthOf = (options: Partial<DataGridOptions<Item>>, props: Partial<DataGridProps<Item>>) =>
    getComputedStyle(gridOf({ withRowNumbers: true, ...options }, props).the("table")).minWidth;
  expect(widthOf({}, { unstyled: true })).toBe("214px");
  expect(widthOf({ tableOptions: { initialState: hidden } }, {})).toBe("64px");
  const bare = {
    withRowSelection: false,
    withRowNumbers: false,
    tableOptions: { initialState: hidden },
  };
  expect(widthOf(bare, {})).toBe("0px");
});

test("the table of the store knows the width of the grid's own columns", () => {
  const { store } = drawnStore({ withRowSelection: true, withRowNumbers: true });
  expect(store.table.getVisibleLeafColumns().map((each) => each.getSize())).toEqual([28, 36, 150]);
});

test.for([true, false])(
  "classes and styles of selectionControl reach the box itself, with several rows allowed %s",
  (enableMultiRowSelection) => {
    const { box } = gridOf(
      { enableMultiRowSelection },
      {
        attributes: { selectionControl: { "data-mine": "" } },
        classes: { selectionControl: "mine" },
        styles: { selectionControl: { opacity: "0.5" } },
      },
    );

    expect([
      box("b").matches(".mine[data-mine]"),
      getComputedStyle(box("b")).opacity,
      box("b").classList.contains(DataGrid.classes.selectionControl),
    ]).toEqual([true, "0.5", true]);
  },
);

test.for([
  { box: "Checkbox", part: "input", enableMultiRowSelection: true },
  { box: "Radio", part: "radio", enableMultiRowSelection: false },
])(
  "attributes of selectionControl join the ones that the theme gives $box",
  ({ box, part, enableMultiRowSelection }) => {
    const { the } = drawn(() => {
      const store = createDataGrid<Item>({
        columns,
        data: items,
        withRowSelection: true,
        enableMultiRowSelection,
      });
      const themed = { attributes: { [part]: { "data-theme": "" } } };
      return (
        <OsechiProvider theme={{ components: { [box]: { defaultProps: themed } } }}>
          <DataGrid<Item> store={store} attributes={{ selectionControl: { "data-mine": "" } }} />
        </OsechiProvider>
      );
    });

    expect(the("tbody input").matches("[data-theme][data-mine]")).toBe(true);
  },
);

test.for(["row", "box"] as const)(
  "after a click on a row, a press with Shift on a %s selects the range and marks no text",
  async (pressed) => {
    const { box, row, selected } = gridOf({}, { selectOnRowClick: true });
    const target = (id: string) => (pressed === "row" ? row(id) : box(id));

    await userEvent.click(row("b"));
    await userEvent.click(target("d"), { modifiers: ["Shift"] });

    expect([selected(), getSelection()?.toString()]).toEqual(["bcd", ""]);
  },
);
