import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type { DataGridColumnDef, DataGridProps } from "#/src/index.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import "#/tests/support/harness.ts";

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

function drawn(props: () => DataGridProps<Person> = () => ({})) {
  const host = document.createElement("div");
  host.style.width = "600px";
  document.body.append(host);
  const dispose = render(
    () => <DataGrid<Person> data={people} columns={columns} {...props()} />,
    host,
  );
  flush();
  leave = () => {
    dispose();
    host.remove();
    leave = undefined;
  };
  const all = <Of extends Element = HTMLElement>(selector: string) => [
    ...host.querySelectorAll<Of>(selector),
  ];
  const look = (selector: string, at = 0) => {
    const element = all(selector)[at];
    if (element === undefined) throw new Error(`the grid has no ${selector} ${at}.`);
    return getComputedStyle(element);
  };
  return { all, look };
}

const root = ".osechi-DataGrid-root";
const row = "tbody tr";
const cell = "tbody tr:nth-child(2) td";
const texts = (elements: readonly Element[]) => elements.map(({ textContent }) => textContent);

test("a plain grid has a border, lines between its rows only, no stripes, small rows and a ScrollArea", () => {
  const { all, look } = drawn();
  expect(look(root).borderStyle).toBe("solid");
  expect(look(cell).borderBlockStartWidth).toBe("1px");
  expect(look(cell).borderInlineEndWidth).toBe("0px");
  expect(look(cell).textOverflow).toBe("ellipsis");
  expect(look("table").tableLayout).toBe("fixed");
  expect(all("table")[0]?.dataset.layout).toBe("fixed");
  expect(all(root)[0]?.dataset.textOverflow).toBe("ellipsis");
  expect(all("[data-striped]")).toHaveLength(0);
  expect(all(root)[0]).toHaveAttribute("data-size", "sm");
  expect(all(".osechi-ScrollArea-viewport")).toHaveLength(1);
});

test("a grid leaves out its border and the lines between its rows, and draws lines between its columns", () => {
  const { look } = drawn(() => ({
    withTableBorder: false,
    withRowBorders: false,
    withColumnBorders: true,
  }));
  expect(look(root).borderStyle).toBe("none");
  expect(look(cell).borderBlockStartWidth).toBe("0px");
  expect(look(cell).borderInlineEndWidth).toBe("1px");
});

test("a subtle line between the rows keeps its own colour, and the other lines take borderColor", () => {
  const red = "rgb(255, 0, 0)";
  const [withRowBorders, setWithRowBorders] = createSignal<boolean | "subtle">(true);
  const { look } = drawn(() => ({ borderColor: red, withRowBorders: withRowBorders() }));
  expect(look(root).borderTopColor).toBe(red);
  expect(look(cell).borderBlockStartColor).toBe(red);
  setWithRowBorders("subtle");
  flush();
  expect(look(cell).borderBlockStartWidth).toBe("1px");
  expect(look(cell).borderBlockStartColor).not.toBe(red);
});

test.each([
  { striped: undefined, rows: [] },
  { striped: false, rows: [] },
  { striped: true, rows: ["0", "2"] },
  { striped: "odd", rows: ["0", "2"] },
  { striped: "even", rows: ["1"] },
] as const)("striped $striped fills the rows $rows", ({ striped, rows }) => {
  const { all, look } = drawn(() => ({ striped, stripedColor: "rgb(0, 0, 255)" }));
  const filled = all(row).filter(
    (each) => getComputedStyle(each).backgroundColor === "rgb(0, 0, 255)",
  );
  expect(filled.map((each) => each.dataset.rowIndex)).toEqual(rows);
  expect(filled.map((each) => each.dataset.striped)).toEqual(rows.map(() => ""));
  expect(look(row, 1).getPropertyValue("--data-grid-striped-color")).toBe("rgb(0, 0, 255)");
});

test("a colour is a palette of the theme or any colour, a radius a step, a number or a length", () => {
  const [radius, setRadius] = createSignal<DataGridProps["radius"]>("md");
  const { all, look } = drawn(() => ({
    borderColor: "red.6",
    stripedColor: "blue.6",
    highlightOnHover: true,
    highlightOnHoverColor: "green.6",
    radius: radius(),
    striped: true,
  }));
  const variable = (name: string) => look(root).getPropertyValue(`--data-grid-${name}`).trim();
  const colors = ["border-color", "striped-color", "hover-color"].map(variable);
  expect(new Set(colors).size).toBe(3);
  for (const color of colors) expect(CSS.supports("color", color), color).toBe(true);
  expect(look(row).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  expect(all("[data-hover]").map((each) => each.dataset.hover)).toEqual(["", "", ""]);
  const step = look(root).borderTopLeftRadius;
  expect(step).toMatch(/^[1-9][\d.]*px$/);
  setRadius(7);
  flush();
  expect(look(root).borderTopLeftRadius).toBe("7px");
});

test("minHeight and height set the height of the rows and the header together", () => {
  const [props, setProps] = createSignal<DataGridProps<Person>>({ minHeight: 300 });
  const { all, look } = drawn(props);
  const scrollbars = () =>
    all(".osechi-ScrollArea-scrollbar").map(({ dataset }) => dataset.orientation);
  const height = () => all(".osechi-DataGrid-scrollContainer")[0]?.getBoundingClientRect().height;
  expect(height()).toBe(300);
  expect(look(".osechi-ScrollArea-viewport").overflowY).toBe("hidden");
  expect(look(".osechi-ScrollArea-viewport").overflowX).not.toBe("hidden");
  expect(scrollbars()).toEqual(["horizontal"]);
  setProps({ height: 60 });
  flush();
  expect(height()).toBe(60);
  expect(look(".osechi-ScrollArea-viewport").overflowY).not.toBe("hidden");
  expect(look(".osechi-ScrollArea-viewport").overflowX).not.toBe("hidden");
  expect(scrollbars()).toEqual(["horizontal", "vertical"]);
});

test("with tableLayout auto the content sets the widths of the columns", () => {
  const { all, look } = drawn(() => ({ tableLayout: "auto" }));
  expect(look("table").tableLayout).toBe("auto");
  expect(look("table").minWidth).not.toBe("280px");
  expect(all("col")).toHaveLength(0);
  expect(all("th")[0]?.getBoundingClientRect().width).not.toBe(200);
});

test("the store of the grid becomes no attribute of its element", () => {
  const { all } = drawn(() => ({ store: createDataGrid<Person>({ data: people, columns }) }));
  expect(all(root)[0]).not.toHaveAttribute("store");
});

test("no setting of the grid becomes an attribute of its element", () => {
  const { all } = drawn(() => ({
    borderColor: "red",
    emptyState: "none",
    getRowProps: () => undefined,
    height: 100,
    highlightOnHover: true,
    highlightOnHoverColor: "red",
    minHeight: 10,
    onCellClick: () => {},
    onRowClick: () => {},
    onRowDoubleClick: () => {},
    radius: 4,
    scrollAreaProps: {},
    size: "md",
    striped: true,
    stripedColor: "red",
    tableLayout: "auto",
    tabularNums: true,
    textOverflow: "clip",
    withColumnBorders: true,
    withRowBorders: true,
    withScrollArea: true,
    withTableBorder: true,
    labels: { rowNumber: "Nr" },
    selectionHitArea: 4,
    selectOnRowClick: true,
  }));
  expect(all(root)[0]?.getAttributeNames().sort()).toEqual([
    "class",
    "data-row-borders",
    "data-size",
    "data-sort-indicator",
    "data-sort-indicator-position",
    "data-tabular-nums",
    "data-text-overflow",
    "data-with-column-borders",
    "data-with-table-border",
    "style",
  ]);
});

test("every part has the class that is named for it", () => {
  const [data, setData] = createSignal(people);
  const { all } = drawn(() => ({ data: data(), emptyState: "Nobody" }));
  const found = () =>
    Object.fromEntries(
      Object.entries(DataGrid.classes).map(([part, name]) => [part, all(`.${name}`).length]),
    );
  expect(found()).toEqual({
    root: 1,
    frame: 1,
    scrollContainer: 1,
    table: 1,
    thead: 1,
    tbody: 1,
    tr: 3,
    th: 2,
    headerCell: 2,
    headerLabel: 2,
    sortIcon: 0,
    resizeHandle: 0,
    resizeGuide: 0,
    td: 6,
    selectAllCheckbox: 0,
    selectionCheckbox: 0,
    selectionControl: 0,
    dragHandle: 0,
    rowNumber: 0,
    emptyState: 0,
    toolbar: 0,
    globalFilter: 0,
    rowCount: 0,
    selectionBar: 0,
    selectionBarCount: 0,
    selectionBarClose: 0,
    clearSelection: 0,
    clearFilters: 0,
    filterChip: 0,
    filterChipControl: 0,
    filterChipLabel: 0,
    filterChipOperator: 0,
    filterChipValue: 0,
    filterChipClear: 0,
    filterChipDropdown: 0,
    expandIcon: 0,
    expandedRow: 0,
    treeIndent: 0,
    treeGuide: 0,
    treeToggle: 0,
    treeLabel: 0,
    footer: 0,
    footerStatus: 0,
    footerPageSize: 0,
    footerPagination: 0,
    footerPages: 0,
  });
  setData([]);
  flush();
  expect(found()).toMatchObject({ tr: 1, td: 1, emptyState: 1 });
  expect(Object.values(DataGrid.classes)).toEqual(
    Object.keys(DataGrid.classes).map((part) => `osechi-DataGrid-${part}`),
  );
});

test("a press or Enter on a grid that listens to nothing raises no error, and a row's own double click is heard first", () => {
  const raised = vi.fn((event: Event) => event.preventDefault());
  window.addEventListener("error", raised);
  try {
    const calls: string[] = [];
    const [props, setProps] = createSignal<DataGridProps<Person>>({});
    const { all } = drawn(props);
    const press = () => {
      all("td")[0]?.click();
      all("td")[0]?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
      all(row)[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    };
    press();
    expect(raised).not.toHaveBeenCalled();
    setProps({
      getRowProps: () => ({ onDblClick: () => calls.push("own") }),
      onRowDoubleClick: () => calls.push("grid"),
    });
    flush();
    press();
    expect(calls).toEqual(["own", "grid"]);
  } finally {
    window.removeEventListener("error", raised);
  }
});

const withControls = column.columns([
  column.accessor("id", { header: "Id", cell: (from) => <i>{from.getValue()}</i> }),
  column.accessor("name", {
    header: () => <input aria-label="Filter" />,
    cell: () => <input aria-label="Name" />,
  }),
]);

test("the elements of a column stay while the column before it is hidden, and those of a row while the row before it goes", () => {
  const [data, setData] = createSignal(people);
  let store: ReturnType<typeof createDataGrid<Person>> | undefined;
  const { all } = drawn(() => {
    store ??= createDataGrid<Person>({
      data,
      columns: withControls,
      getRowId: (person) => person.id,
    });
    return { store };
  });
  const [filter] = all("th input");
  const names = all("td input");
  store?.table.getColumn("id")?.toggleVisibility(false);
  flush();
  expect(all("th")).toHaveLength(1);
  expect(all("th input")).toEqual([filter]);
  expect(all("td input")).toEqual(names);
  setData(people.slice(1));
  flush();
  expect(all("td input")).toEqual(names.slice(1));
});

test("the elements of a row and of a column move with it", () => {
  const [data, setData] = createSignal(people);
  let store: ReturnType<typeof createDataGrid<Person>> | undefined;
  const { all } = drawn(() => {
    store ??= createDataGrid<Person>({
      data,
      columns: column.columns([
        ...withControls,
        column.accessor("age", {
          header: () => <input aria-label="Least age" />,
          cell: () => <input aria-label="Age" />,
        }),
      ]),
      getRowId: (person) => person.id,
    });
    return { store };
  });
  const [filter, least] = all("th input");
  const rows = all(row);
  const names = all('td [aria-label="Name"]');
  const ages = all('td [aria-label="Age"]');
  const rotated = <Item,>([first, ...rest]: readonly Item[]) => [...rest, first];
  setData([...people.slice(1), ...people.slice(0, 1)]);
  flush();
  expect(texts(all("td i"))).toEqual(["b", "c", "a"]);
  expect(all(row)).toEqual(rotated(rows));
  expect(all('td [aria-label="Name"]')).toEqual(rotated(names));
  store?.table.getColumn("age")?.pin("start");
  flush();
  expect(texts(all("th"))).toEqual(["", "Id", ""]);
  expect(all("th input")).toEqual([least, filter]);
  expect(all('td [aria-label="Name"]')).toEqual(rotated(names));
  expect(all('td [aria-label="Age"]')).toEqual(rotated(ages));
});

test("each place of a split group keeps its header while the last column is hidden", () => {
  let store: ReturnType<typeof createDataGrid<Person>> | undefined;
  const fold = (): JSX.Element => <button type="button">Fold</button>;
  const { all } = drawn(() => {
    store ??= createDataGrid<Person>({
      data: people,
      columns: column.columns([
        column.accessor("id", { header: "Id" }),
        column.group({ id: "person", header: fold, columns }),
        column.accessor("id", { id: "again", header: "Again" }),
      ]),
      tableOptions: { initialState: { columnPinning: { start: ["age"], end: [] } } },
    });
    return { store };
  });
  const folds = all("th button");
  expect(folds).toHaveLength(2);
  store?.table.getColumn("again")?.toggleVisibility(false);
  flush();
  expect(texts(all("th"))).not.toContain("Again");
  expect(all("th button")).toEqual(folds);
});

test("the first place of a split group keeps its header when the group is whole again", () => {
  let store: ReturnType<typeof createDataGrid<Person>> | undefined;
  const { all } = drawn(() => {
    store ??= createDataGrid<Person>({
      data: people,
      columns: column.columns([
        column.accessor("id", { header: "Id" }),
        column.group({ id: "person", header: () => <input aria-label="Person" />, columns }),
      ]),
      tableOptions: { initialState: { columnPinning: { start: ["name"], end: [] } } },
    });
    return { store };
  });
  const [first, second] = all("th input");
  expect(second).toBeDefined();
  store?.table.getColumn("name")?.pin(false);
  flush();
  expect(all("th input")).toEqual([first]);
});

test("a header tells its column, a group that it is one, and an empty place that it is one", () => {
  const { all } = drawn(() => ({
    columns: column.columns([
      column.accessor("id", { header: "Id" }),
      column.group({ id: "person", header: "Person", columns }),
    ]),
  }));
  const told = all("th").map(({ textContent, dataset }) => [
    textContent,
    dataset.columnId,
    dataset.headerGroup,
    dataset.placeholder,
  ]);
  expect(told).toEqual([
    ["", undefined, undefined, ""],
    ["Person", undefined, "", undefined],
    ["Id", "id", undefined, undefined],
    ["Name", "name", undefined, undefined],
    ["Age", "age", undefined, undefined],
  ]);
});

test("the templates of a column receive its cell, row, column, header and table", () => {
  const given: DataGridColumnDef<Person>[] = [
    column.accessor("name", {
      id: "who",
      header: ({ column, header, table }) =>
        `${column.id} ${header.column.id} ${table.getRowModel().rows.length}`,
      cell: ({ cell, column, row, table, renderValue }) =>
        [
          cell.column.id,
          column.id,
          row.original.age,
          table.getRowModel().rows.length,
          renderValue(),
        ].join(" "),
    }),
  ];
  const { all } = drawn(() => ({ columns: given }));
  expect(texts(all("th"))).toEqual(["who who 3"]);
  expect(texts(all("td"))).toEqual(["who who 36 3 Ada", "who who 20 3 Bo", "who who 28 3 Cy"]);
});

test.each([
  { withLastColumnResizing: false, line: "0px" },
  { withLastColumnResizing: true, line: "1px" },
])(
  "the line after the last column is $line in the header and in the rows with withLastColumnResizing $withLastColumnResizing",
  ({ withLastColumnResizing, line }) => {
    const { look } = drawn(() => ({
      store: createDataGrid<Person>({ data: people, columns, withColumnResizing: true }),
      withColumnBorders: true,
      withLastColumnResizing,
    }));
    expect(look("thead th:last-of-type").borderInlineEndWidth).toBe(line);
    expect(look("tbody td:last-of-type").borderInlineEndWidth).toBe(line);
  },
);

test("the row that says there is nothing has no line at the edge of the grid", () => {
  const { look } = drawn(() => ({
    store: createDataGrid<Person>({ data: [], columns, withColumnResizing: true }),
    emptyState: "Nobody",
    withColumnBorders: true,
    withLastColumnResizing: true,
  }));
  expect(look("tbody td").borderInlineEndWidth).toBe("0px");
});
