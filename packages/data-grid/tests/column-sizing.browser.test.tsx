import { DirectionProvider, OsechiProvider } from "@osechi/core";
import {
  autosizeColumns,
  createDataGrid,
  DataGrid,
  type DataGridColumnDef,
  type DataGridOptions,
  type DataGridProps,
  type DataGridStore,
} from "@osechi/data-grid";
import { createSignal, flush, merge } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";

type Person = { name: string; age: number; city: string; country: string };

const data: readonly Person[] = [
  { name: "Alice", age: 30, city: "Paris", country: "France" },
  { name: "Bob", age: 25, city: "Berlin", country: "Germany" },
];

const columns: readonly DataGridColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name", size: 100 },
  { accessorKey: "age", header: "Age", enableResizing: false },
  { accessorKey: "city", header: "City" },
  { accessorKey: "country", header: "Country" },
];

await builtStylesheetLoaded();

const handleSelector = ".osechi-DataGrid-resizeHandle";
const guideSelector = ".osechi-DataGrid-resizeGuide";

function must<Value>(value: Value | null | undefined, label: string): Value {
  if (value === null || value === undefined) throw new Error(`Missing ${label}.`);
  return value;
}

function renderGrid(
  storeOptions: Partial<DataGridOptions<Person>> = {},
  props: Omit<DataGridProps<Person>, "store"> = {},
  dir?: "ltr" | "rtl",
) {
  let store!: DataGridStore<Person>;
  const view = drawn(() => {
    const content = () => {
      store = createDataGrid<Person>(
        merge(
          {
            data,
            columns,
            withColumnResizing: true,
          },
          storeOptions,
        ),
      );
      return <DataGrid store={store} {...props} />;
    };
    return dir ? (
      <DirectionProvider initialDirection={dir} detectDirection={false}>
        {content()}
      </DirectionProvider>
    ) : (
      content()
    );
  }, 800);
  return { ...view, store };
}

function pointer(target: EventTarget, type: string, clientX: number, init: PointerEventInit = {}) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, ...init }),
  );
  flush();
}

const press = (handle: Element, clientX: number, init?: PointerEventInit) =>
  pointer(handle, "pointerdown", clientX, init);
const moveTo = (clientX: number, init?: PointerEventInit) =>
  pointer(document, "pointermove", clientX, init);
const release = (clientX: number, init?: PointerEventInit) =>
  pointer(document, "pointerup", clientX, init);

test("infers withColumnResizing from sizing options and respects explicit false", () => {
  drawn(() => {
    const fromSizing = createDataGrid({ data, columns, columnSizing: { name: 120 } });
    const fromCallback = createDataGrid({ data, columns, onColumnSizingChange: () => {} });
    const fromMode = createDataGrid({ data, columns, columnResizeMode: "onChange" });
    const off = createDataGrid({
      data,
      columns,
      withColumnResizing: false,
      onColumnSizingChange: () => {},
    });
    const plain = createDataGrid({ data, columns });
    expect([
      fromSizing.withColumnResizing,
      fromCallback.withColumnResizing,
      fromMode.withColumnResizing,
      off.withColumnResizing,
      plain.withColumnResizing,
    ]).toEqual([true, true, true, false, false]);
    return <div />;
  });
});

test("renders one handle per resizable boundary and skips utility columns", () => {
  const { all } = renderGrid({ withRowSelection: true, withRowNumbers: true });
  const headers = all("thead th");
  expect(headers.map((header) => Boolean(header.querySelector(handleSelector)))).toEqual([
    false,
    false,
    true,
    false,
    true,
    false,
  ]);
});

test("keeps the last column sized and appends a fill column with withLastColumnResizing", () => {
  const { all, the } = renderGrid({}, { withLastColumnResizing: true });
  const cols = all<HTMLElement>("colgroup col");
  expect(cols).toHaveLength(5);
  expect(cols[3]?.style.width).toBe("150px");
  expect(cols[4]?.getAttribute("style")).toBeNull();
  expect(all("thead th")[3]?.querySelector(handleSelector)).not.toBeNull();
  expect(the(".osechi-DataGrid-root")).toHaveAttribute("data-last-column-resize-buffer");
});

test.each(["sm", "lg"] as const)(
  "a handle at the end adds nothing to scroll and leaves the label of its header free at %s",
  (size) => {
    for (const tableLayout of ["fixed", "auto"] as const) {
      const { all, the } = renderGrid(
        { columns: columns.map((each) => ({ ...each, size: 300 })) },
        { withLastColumnResizing: true, tableLayout, size },
      );
      const table = the("table").getBoundingClientRect();
      const handle = must(all(handleSelector).at(-1), "last handle").getBoundingClientRect();
      const label = must(all(".osechi-DataGrid-headerLabel").at(-1), "last label");
      const header = must(label.closest("th"), "last header").getBoundingClientRect();
      const padding = Number.parseFloat(
        getComputedStyle(must(label.parentElement, "header cell")).paddingInlineEnd,
      );
      expect(handle.right, tableLayout).toBeLessThanOrEqual(table.right);
      expect(handle.left, tableLayout).toBeGreaterThanOrEqual(header.right - padding - 0.5);
    }
  },
);

test("does not add a fill column or handle when resizing is disabled", () => {
  const { all } = renderGrid({ withColumnResizing: false }, { withLastColumnResizing: true });
  expect(all("colgroup col")).toHaveLength(4);
  expect(all("colgroup col")[3]?.getAttribute("style")).toBeNull();
  expect(all(handleSelector)).toHaveLength(0);
});

test("uses the final visible column and respects enableResizing: false", () => {
  const hidden = renderGrid(
    { tableOptions: { initialState: { columnVisibility: { country: false } } } },
    { withLastColumnResizing: true },
  );
  expect(hidden.all("thead th")[2]?.querySelector(handleSelector)).not.toBeNull();

  const disabled = renderGrid(
    {
      columns: [
        ...columns.slice(0, 3),
        { accessorKey: "country", header: "Country", enableResizing: false },
      ],
    },
    { withLastColumnResizing: true },
  );
  expect(disabled.all("thead th")[3]?.querySelector(handleSelector)).toBeNull();
  expect(disabled.all("colgroup col")).toHaveLength(4);
});

test("uses the rendered last column after pinning to decide whether to add a fill column", () => {
  const pinnedDisabled = renderGrid(
    {
      tableOptions: { initialState: { columnPinning: { start: ["country"], end: [] } } },
      columns: [
        ...columns.slice(0, 3),
        { accessorKey: "country", header: "Country", enableResizing: false },
      ],
    },
    { withLastColumnResizing: true },
  );
  const headers = pinnedDisabled.all("thead th");
  expect(headers.at(-1)).toHaveAttribute("data-column-id", "city");
  expect(headers.at(-1)?.querySelector(handleSelector)).not.toBeNull();
  expect(pinnedDisabled.all("colgroup col")).toHaveLength(5);

  const pinnedLast = renderGrid(
    { tableOptions: { initialState: { columnPinning: { start: [], end: ["age"] } } } },
    { withLastColumnResizing: true },
  );
  expect(pinnedLast.all("thead th").at(-1)).toHaveAttribute("data-column-id", "age");
  expect(pinnedLast.all("thead th").at(-1)?.querySelector(handleSelector)).toBeNull();
  expect(pinnedLast.all("colgroup col")).toHaveLength(4);
});

test("shows the guide while dragging in onEnd mode and commits the size on release", () => {
  const { all, host, store } = renderGrid();
  const handle = must(all(handleSelector)[0], "resize handle");
  expect(host.querySelector(guideSelector)).toBeNull();

  press(handle, 100);
  expect(host.querySelector("th[data-resizing]")).toHaveTextContent("Name");
  expect(host.querySelector(guideSelector)).not.toBeNull();

  moveTo(120);
  expect(store.columnSizing.name).toBeUndefined();
  release(120);
  expect(host.querySelector(guideSelector)).toBeNull();
  expect(store.columnSizing.name).toBe(120);
});

test("resizes the column live in onChange mode", () => {
  const { all, store } = renderGrid({ columnResizeMode: "onChange" });
  const handle = must(all(handleSelector)[0], "resize handle");
  press(handle, 100);
  moveTo(145);
  expect(store.columnSizing.name).toBe(145);
  release(145);
  expect(store.columnSizing.name).toBe(145);
});

test("resizes the last column and shrinks it while keeping the fill column", () => {
  const { all, store } = renderGrid({}, { withLastColumnResizing: true });
  const handle = must(all("thead th")[3]?.querySelector(handleSelector), "last resize handle");
  press(handle, 100);
  moveTo(140);
  release(140);
  expect(store.columnSizing.country).toBe(190);

  press(handle, 100);
  moveTo(60);
  release(60);
  expect(store.columnSizing.country).toBe(150);
  expect(all("colgroup col").at(-1)?.getAttribute("style")).toBeNull();
});

test("a finger resizes a column, and a second finger changes nothing", () => {
  const { all, host, store } = renderGrid();
  const finger = { pointerType: "touch", pointerId: 5 };
  const other = { pointerType: "touch", pointerId: 6 };
  press(must(all(handleSelector)[0], "resize handle"), 100, finger);
  moveTo(130, finger);
  moveTo(300, other);
  release(300, other);
  expect(store.columnSizing.name).toBeUndefined();
  release(130, finger);
  expect(store.columnSizing.name).toBe(130);
  expect(host.querySelector(guideSelector)).toBeNull();
});

test("a press with another button than the primary one resizes nothing", () => {
  const { all, host, store } = renderGrid();
  press(must(all(handleSelector)[0], "resize handle"), 100, { button: 2 });
  expect(host.querySelector(guideSelector)).toBeNull();
  moveTo(150);
  release(150);
  expect(store.columnSizing).toEqual({});
});

test("a press that does not move tells the app of no new width", () => {
  const onColumnSizingChange = vi.fn();
  const { all } = renderGrid({ onColumnSizingChange });
  press(must(all(handleSelector)[0], "resize handle"), 100);
  release(100);
  expect(onColumnSizingChange).not.toHaveBeenCalled();
});

test("the guide goes when the column leaves the grid during a drag", () => {
  const { all, host, store } = renderGrid();
  press(must(all(handleSelector)[0], "resize handle"), 100);
  moveTo(130);
  store.table.getColumn("name")?.toggleVisibility(false);
  flush();
  expect(host.querySelector(guideSelector)).toBeNull();
  release(130);
  store.table.getColumn("name")?.toggleVisibility(true);
  flush();
  expect(host.querySelector("[data-resizing]")).toBeNull();
  expect(store.columnSizing).toEqual({});
});

test("the app is told a width within the limits of the column", () => {
  const { all, store } = renderGrid({
    columns: [
      { accessorKey: "name", header: "Name", size: 100, maxSize: 130 },
      ...columns.slice(1),
    ],
  });
  press(must(all(handleSelector)[0], "resize handle"), 100);
  moveTo(400);
  release(400);
  expect(store.columnSizing.name).toBe(130);
});

test.each(["onEnd", "onChange"] as const)(
  "a drag that the browser cancels leaves the width as it was with %s",
  (columnResizeMode) => {
    const { all, host, store } = renderGrid({ columnResizeMode });
    press(must(all(handleSelector)[0], "resize handle"), 100);
    moveTo(130);
    pointer(document, "pointercancel", 130);
    expect(store.table.getColumn("name")?.getSize()).toBe(100);
    expect(host.querySelector(guideSelector)).toBeNull();
  },
);

test("autosizeColumns stores a width within the limits of the column", () => {
  const { host, store } = renderGrid({
    columns: [
      { accessorKey: "name", header: "Name", minSize: 180 },
      { accessorKey: "city", header: "City", maxSize: 60 },
    ],
    data: [{ name: "A", age: 1, city: "A city with a long name", country: "FR" }],
  });
  autosizeColumns(store.table, host);
  flush();
  expect(store.columnSizing).toEqual({ name: 180, city: 60 });
});

test("autosizeColumns leaves the page's own fields as they are", () => {
  const { host, store } = renderGrid({
    columns: [
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => <input type="radio" name="person" checked={row.index === 0} />,
      },
    ],
  });
  const checked = () => [...host.querySelectorAll("input")].map((input) => input.checked);
  expect(checked()).toEqual([true, false]);
  autosizeColumns(store.table, host);
  flush();
  expect(checked()).toEqual([true, false]);
});

test("autosizeColumns stores no width for the columns of boxes and numbers", () => {
  const { host, store } = renderGrid({ withRowSelection: true, withRowNumbers: true });
  autosizeColumns(store.table, host);
  flush();
  expect(Object.keys(store.columnSizing).sort()).toEqual(["age", "city", "country", "name"]);
});

test("clamps the resize guide and committed width to minSize and maxSize", () => {
  const { all, store, the } = renderGrid({
    columns: [
      { accessorKey: "name", header: "Name", size: 100, minSize: 80, maxSize: 130 },
      ...columns.slice(1),
    ],
  });
  const handle = must(all(handleSelector)[0], "resize handle");
  const root = the(".osechi-DataGrid-root");
  const headerRight = () =>
    must(all("thead th")[0], "first header").getBoundingClientRect().right -
    root.getBoundingClientRect().left -
    root.clientLeft;

  const initialEdge = headerRight();
  press(handle, 100);
  moveTo(200);
  expect(parseFloat(the(guideSelector).style.left)).toBeCloseTo(initialEdge + 30, 1);
  release(200);
  expect(store.table.getColumn("name")?.getSize()).toBe(130);

  const grownEdge = headerRight();
  press(handle, 100);
  moveTo(1);
  expect(parseFloat(the(guideSelector).style.left)).toBeCloseTo(grownEdge - 50, 1);
  release(1);
  expect(store.table.getColumn("name")?.getSize()).toBe(80);
});

test("places the group resize guide where the proportionally distributed leaf sizes end", () => {
  const { store, the } = renderGrid({
    columns: [
      { accessorKey: "name", header: "Name", size: 100 },
      {
        id: "location",
        header: "Location",
        columns: [
          { accessorKey: "city", header: "City", size: 100, minSize: 80, maxSize: 130 },
          { accessorKey: "country", header: "Country", size: 200 },
        ],
      },
      { accessorKey: "age", header: "Age" },
    ],
  });
  const root = the(".osechi-DataGrid-root");
  const group = the("th[data-header-group]");
  const initialEdge =
    group.getBoundingClientRect().right - root.getBoundingClientRect().left - root.clientLeft;
  press(must(group.querySelector(handleSelector), "group resize handle"), 100);
  moveTo(200);
  const guideLeft = parseFloat(the(guideSelector).style.left);
  release(200);

  expect(store.table.getColumn("city")?.getSize()).toBe(130);
  expect(store.table.getColumn("country")?.getSize()).toBe(266.67);
  expect(guideLeft).toBeCloseTo(initialEdge + (130 + 266.67 - 300), 1);
});

test("autosizes only the resizable leaf columns of a group header on double-click", () => {
  const { store, the } = renderGrid({
    columns: [
      {
        header: "Person",
        columns: [
          {
            header: "Identity",
            columns: [{ accessorKey: "name", header: "Name", size: 100, enableResizing: false }],
          },
          { accessorKey: "city", header: "City", size: 100 },
          { accessorKey: "country", header: "Country", size: 200 },
        ],
      },
      { accessorKey: "age", header: "Age" },
    ],
  });
  const [person, identity] = [...the("thead").querySelectorAll("th[data-header-group]")];
  expect(identity?.querySelector(handleSelector)).toBeNull();
  person
    ?.querySelector(handleSelector)
    ?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  flush();
  expect(Object.keys(store.columnSizing).sort()).toEqual(["city", "country"]);
});

test("defaults columnResizeDirection to DirectionProvider and respects explicit override", () => {
  const rtl = renderGrid({}, {}, "rtl");
  expect(rtl.store.table.options.columnResizeDirection).toBe("rtl");

  const override = renderGrid({ columnResizeDirection: "ltr" }, {}, "rtl");
  expect(override.store.table.options.columnResizeDirection).toBe("ltr");
});

test("resizes enabled nested leaves in RTL (onEnd)", () => {
  const { all, store, the } = renderGrid(
    {
      columnResizeMode: "onEnd",
      columns: [
        {
          header: "Person",
          columns: [
            {
              header: "Identity",
              columns: [{ accessorKey: "name", header: "Name", size: 100, enableResizing: false }],
            },
            { accessorKey: "city", header: "City", size: 100, maxSize: 115 },
            { accessorKey: "country", header: "Country", size: 200 },
          ],
        },
        { accessorKey: "age", header: "Age" },
      ],
    },
    {},
    "rtl",
  );
  const root = the(".osechi-DataGrid-root");
  const person = must(all("th[data-header-group]")[0], "group header");
  const initialLeft =
    person.getBoundingClientRect().left - root.getBoundingClientRect().left - root.clientLeft;
  const handle = must(person.querySelector(handleSelector), "group resize handle");
  press(handle, 100);
  moveTo(40);
  expect(parseFloat(the(guideSelector).style.left)).toBeCloseTo(initialLeft - 55, 1);
  expect(store.table.getColumn("country")?.getSize()).toBe(200);
  release(40);
  expect(store.table.getColumn("city")?.getSize()).toBe(115);
  expect(store.table.getColumn("country")?.getSize()).toBe(240);
  expect(store.columnSizing).not.toHaveProperty("name");
});

test("keeps controlled columnSizing in sync with the app", () => {
  const [sizing, setSizing] = createSignal<Record<string, number>>({ name: 140 });
  const { all, store } = renderGrid({
    get columnSizing() {
      return sizing();
    },
    onColumnSizingChange: setSizing,
  });
  expect(all<HTMLElement>("colgroup col")[0]?.style.width).toBe("140px");
  press(must(all(handleSelector)[0], "resize handle"), 100);
  moveTo(160);
  release(160);
  expect(sizing().name).toBe(200);
  expect(store.columnSizing.name).toBe(200);
  expect(all<HTMLElement>("colgroup col")[0]?.style.width).toBe("200px");
});

test("autosizeColumns measures content, ignores spanning cells, and removes the temporary table", () => {
  const baseline = renderGrid();
  autosizeColumns(baseline.store.table, baseline.host, { minWidth: 50, maxWidth: 500 });
  flush();

  const { host, store, the } = renderGrid();
  const spanning = the('td[data-column-id="city"]');
  spanning.setAttribute("colspan", "2");
  spanning.textContent = "x".repeat(80);

  autosizeColumns(store.table, host, { minWidth: 50, maxWidth: 500 });
  flush();
  expect(host.querySelectorAll("table")).toHaveLength(1);
  expect(store.columnSizing.name).toBeGreaterThanOrEqual(50);
  expect(store.table.getColumn("city")?.getSize()).toBe(
    baseline.store.table.getColumn("city")?.getSize(),
  );
});

test("autosizeColumns leaves columns without rendered cells unchanged", () => {
  const { host, store } = renderGrid();
  store.table.setColumnSizing({ country: 300 });
  flush();
  for (const cell of host.querySelectorAll('[data-column-id="country"]')) {
    cell.removeAttribute("data-column-id");
  }
  autosizeColumns(store.table, host);
  flush();
  expect(store.columnSizing.country).toBe(300);
});

test("autosizeColumns leaves empty grid columns unchanged when includeHeaders is false", () => {
  const { host, store } = renderGrid({ data: [] });
  store.table.setColumnSizing({ name: 200, age: 150 });
  flush();
  autosizeColumns(store.table, host, { includeHeaders: false });
  flush();
  expect(store.columnSizing).toEqual({ name: 200, age: 150 });
});

test("autosizeColumns does not shrink columns past minWidth or grow past maxWidth", () => {
  const { host, store } = renderGrid({
    data: [{ name: "A", age: 1, city: "Long city name ".repeat(10), country: "FR" }],
  });
  autosizeColumns(store.table, host, { minWidth: 90, maxWidth: 220 });
  flush();
  expect(store.columnSizing.name).toBe(90);
  expect(store.columnSizing.city).toBe(220);
});

test("resize handle click does not trigger column sorting", () => {
  const { all, store } = renderGrid({
    columns: [
      { accessorKey: "name", header: "Name", size: 120, enableSorting: true },
      ...columns.slice(1),
    ],
  });
  all(handleSelector)[0]?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  flush();
  expect(store.sorting).toEqual([]);
});

test("omits the trailing group resize handle when the last leaf is not resizable and there is no buffer", () => {
  const { all, the } = renderGrid(
    {
      columns: [
        { accessorKey: "name", header: "Name", size: 100 },
        {
          id: "tail",
          header: "Tail",
          columns: [
            { accessorKey: "city", header: "City", size: 120 },
            { accessorKey: "country", header: "Country", size: 120, enableResizing: false },
          ],
        },
      ],
    },
    { withLastColumnResizing: true },
  );
  expect(the(".osechi-DataGrid-root")).not.toHaveAttribute("data-last-column-resize-buffer");
  expect(all("colgroup col")).toHaveLength(3);
  expect(the("th[data-header-group]").querySelector(handleSelector)).toBeNull();
});

test("autosizeColumns skips onColumnSizingChange when no cells are measured", () => {
  const onColumnSizingChange = vi.fn();
  const { host, store } = renderGrid({ data: [], onColumnSizingChange });
  autosizeColumns(store.table, host, { includeHeaders: false });
  flush();
  expect(onColumnSizingChange).not.toHaveBeenCalled();
});

test("autosizeColumns removes the temporary measuring table even if measurement throws", () => {
  const { host, store } = renderGrid();
  const spy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => {
    throw new Error("boom");
  });
  try {
    expect(() => autosizeColumns(store.table, host)).toThrow("boom");
  } finally {
    spy.mockRestore();
  }
  expect(host.querySelectorAll("table")).toHaveLength(1);
});

test.each([false, true])(
  "the handle and the guide take what the theme and the app give their parts, with unstyled %s",
  (unstyled) => {
    const themed = "DataGrid";
    const { all } = drawn(() => {
      const store = createDataGrid<Person>({ data, columns, withColumnResizing: true });
      return (
        <OsechiProvider
          theme={{
            components: {
              [themed]: { classes: { resizeHandle: "theme-handle", resizeGuide: "theme-guide" } },
            },
          }}
        >
          <DataGrid<Person>
            store={store}
            unstyled={unstyled}
            attributes={{
              resizeHandle: { "data-test-id": "handle" },
              resizeGuide: { "data-test-id": "guide" },
            }}
            classes={() => ({ resizeHandle: "own-handle", resizeGuide: "own-guide" })}
            styles={{ resizeHandle: { opacity: "0.5" }, resizeGuide: { opacity: "0.25" } }}
          />
        </OsechiProvider>
      );
    });
    const [handle] = all(handleSelector);
    press(must(handle, "handle"), 100);
    const [guide] = all(guideSelector);
    const parts = [
      { element: must(handle, "handle"), name: "handle", opacity: "0.5", stable: handleSelector },
      { element: must(guide, "guide"), name: "guide", opacity: "0.25", stable: guideSelector },
    ];
    for (const { element, name, opacity, stable } of parts) {
      const given = [stable.slice(1), `theme-${name}`, `own-${name}`];
      const others = [...element.classList].filter((each) => !given.includes(each));
      expect([...element.classList]).toEqual(expect.arrayContaining(given));
      expect(others.length === 0, `${name} has no class of the library's look`).toBe(unstyled);
      expect(element).toHaveAttribute("data-test-id", name);
      expect(element.style.opacity).toBe(opacity);
    }
    release(100);
  },
);

test.each([
  { withColumnBorders: false },
  { withColumnBorders: true },
  { withColumnBorders: "data" },
  { size: "xs" },
] as const)("the line to drag is drawn with %o", (props) => {
  const { the } = renderGrid({}, props);
  const line = getComputedStyle(the(handleSelector), "::before");
  expect(Number.parseFloat(line.width)).toBe(1);
  expect(Number.parseFloat(line.height)).toBeGreaterThan(12);
});
