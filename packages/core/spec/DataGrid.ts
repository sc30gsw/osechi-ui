import { expect } from "vite-plus/test";
import {
  computed,
  fixture,
  pixelsInRem,
  radiusLengths,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type {
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "borderColor",
    "columns",
    "data",
    "emptyState",
    "getRowProps",
    "height",
    "highlightOnHover",
    "highlightOnHoverColor",
    "minHeight",
    "onCellClick",
    "onRowClick",
    "onRowDoubleClick",
    "radius",
    "scrollAreaProps",
    "size",
    "store",
    "striped",
    "stripedColor",
    "tableLayout",
    "tabularNums",
    "textOverflow",
    "withColumnBorders",
    "withRowBorders",
    "withScrollArea",
    "withTableBorder",
  ],
  parts: ["root", "scrollContainer", "table", "thead", "tbody", "tr", "th", "td", "emptyState"],
  variables: [
    "--data-grid-border-color",
    "--data-grid-height",
    "--data-grid-hover-color",
    "--data-grid-min-height",
    "--data-grid-radius",
    "--data-grid-striped-color",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type GridEntry = FunctionEntry<typeof reference>;

type GridProps = Partial<PropsOf<"DataGrid">>;

const records = [
  { name: "Ada", age: 36 },
  { name: "Bo", age: 20 },
  { name: "Cy", age: 28 },
];

const columns = [
  { id: "name", accessorKey: "name", header: "Name", size: 200 },
  { id: "age", accessorKey: "age", header: "Age", size: 80, meta: { align: "end" } },
] as unknown as NonNullable<GridProps["columns"]>;

const shown = { data: records, columns, style: { width: "400px" } } as const;

const grid = (props: GridProps = {}): Node<"DataGrid"> =>
  fixture("DataGrid", { ...shown, ...props });

const untyped = (props: Props): Node<"DataGrid"> =>
  unbuilt("DataGrid", { data: [], columns, emptyState: "Nobody", size: "md", ...props });

const rowsOf = ({ all }: Rendered) => all({ part: "tr" });

const cellsOf = ({ all }: Rendered) => all({ part: "td" });

const texts = (elements: readonly HTMLElement[]) => elements.map(({ textContent }) => textContent);

const heightOf = (element: HTMLElement) => element.getBoundingClientRect().height;

const lineOver = (element: HTMLElement | undefined) =>
  element === undefined ? "none" : computed(element, "border-top-width");

const calls: string[] = [];

const recorded = (name: string) => () => {
  calls.push(name);
};

const firstCell = (rendered: Rendered): HTMLElement => {
  const [cell] = cellsOf(rendered);
  if (cell === undefined) throw new Error("It has no cell.");
  return cell;
};

const contentEntries: GridEntry[] = [
  {
    id: "DataGrid.records.data",
    says: "each record of data is a row, with one cell for each column",
    about: "prop data",
    fixture: grid(),
    assert: (rendered) => {
      expect(texts(cellsOf(rendered))).toEqual(["Ada", "36", "Bo", "20", "Cy", "28"]);
      rendered.update({ data: records.slice(1) });
      expect(texts(cellsOf(rendered))).toEqual(["Bo", "20", "Cy", "28"]);
    },
    status: "holds",
  },
  {
    id: "DataGrid.records.columns",
    says: "each column has a header cell of scope col, and both name the column in data-column-id",
    about: "prop columns",
    fixture: grid(),
    assert: (rendered) => {
      const headers = rendered.all({ part: "th" });
      expect(texts(headers)).toEqual(["Name", "Age"]);
      expect(headers.map((header) => header.getAttribute("scope"))).toEqual(["col", "col"]);
      expect(headers.map((header) => header.dataset.columnId)).toEqual(["name", "age"]);
      expect(firstCell(rendered).dataset.columnId).toBe("name");
    },
    status: "holds",
  },
  {
    id: "DataGrid.records.no-columns",
    says: "a grid with neither store nor data renders an empty table",
    about: "prop store",
    fixture: fixture("DataGrid", {}),
    assert: (rendered) => {
      expect(rendered.all({ part: "table" })).toHaveLength(1);
      expect(rowsOf(rendered)).toHaveLength(0);
    },
    status: "holds",
  },
  {
    id: "DataGrid.records.empty-state",
    says: "emptyState stands in one cell over every column while there are no rows, and nothing stands there without it",
    about: "prop emptyState",
    fixture: grid({ data: [], emptyState: "Nobody" }),
    assert: (rendered) => {
      const cells = () => rendered.all({ part: "emptyState" });
      expect(texts(cells())).toEqual(["Nobody"]);
      expect(cells()[0]?.closest("td")?.colSpan).toBe(2);
      rendered.update({ data: records });
      expect(cells()).toHaveLength(0);
      rendered.update({ data: [], emptyState: undefined });
      expect(cells()).toHaveLength(0);
    },
    status: "holds",
  },
];

const lineEntries: GridEntry[] = [
  {
    id: "DataGrid.lines.table",
    says: "a line stands around the grid unless withTableBorder is false",
    about: "prop withTableBorder",
    fixture: grid(),
    assert: ({ root, update }) => {
      expect(computed(root, "border-top-width")).toBe("1px");
      update({ withTableBorder: false });
      expect(computed(root, "border-top-width")).toBe("0px");
    },
    status: "holds",
  },
  {
    id: "DataGrid.lines.rows",
    says: "a line stands over each row but the first unless withRowBorders is false, and subtle draws it in another colour",
    about: "prop withRowBorders",
    fixture: grid(),
    assert: (rendered) => {
      const lines = () => {
        const cells = cellsOf(rendered);
        return [cells[0], cells[2], cells[4]].map(lineOver);
      };
      const colour = () => computed(firstCell(rendered), "border-top-color");
      expect(lines()).toEqual(["0px", "1px", "1px"]);
      const full = colour();
      rendered.update({ withRowBorders: "subtle" });
      expect(lines()).toEqual(["0px", "1px", "1px"]);
      expect(colour()).not.toBe(full);
      rendered.update({ withRowBorders: false });
      expect(lines()).toEqual(["0px", "0px", "0px"]);
    },
    status: "holds",
  },
  {
    id: "DataGrid.lines.columns",
    says: "withColumnBorders draws a line after each column but the last",
    about: "prop withColumnBorders",
    fixture: grid(),
    assert: (rendered) => {
      const lines = () =>
        cellsOf(rendered)
          .slice(0, 2)
          .map((cell) => computed(cell, "border-inline-end-width"));
      expect(lines()).toEqual(["0px", "0px"]);
      rendered.update({ withColumnBorders: true });
      expect(lines()).toEqual(["1px", "0px"]);
    },
    status: "holds",
  },
  {
    id: "DataGrid.lines.color",
    says: "borderColor colours the line around the grid and those between the rows",
    about: "prop borderColor",
    fixture: grid({ borderColor: "salmon" }),
    assert: (rendered) => {
      expect(computed(rendered.root, "border-top-color")).toBe(testColours.salmon);
      expect(computed(firstCell(rendered), "border-top-color")).toBe(testColours.salmon);
    },
    status: "holds",
  },
  {
    id: "DataGrid.lines.color-variable",
    says: "borderColor writes --data-grid-border-color on the root",
    about: "variable --data-grid-border-color",
    fixture: grid({ borderColor: "salmon" }),
    assert: ({ root }) => {
      expect(computed(root, "--data-grid-border-color")).toBe("salmon");
    },
    status: "holds",
  },
  {
    id: "DataGrid.lines.radius",
    says: "radius rounds the corners, by a step of the scale or a length",
    about: "prop radius",
    fixture: grid({ radius: "md" }),
    assert: ({ root, update }) => {
      expect(computed(root, "border-top-left-radius")).toBe(radiusLengths.md);
      update({ radius: 6 });
      expect(computed(root, "border-top-left-radius")).toBe("6px");
    },
    status: "holds",
  },
  {
    id: "DataGrid.lines.radius-variable",
    says: "radius writes --data-grid-radius on the root",
    about: "variable --data-grid-radius",
    fixture: grid({ radius: 32 }),
    assert: ({ root }) => {
      expect(computed(root, "--data-grid-radius")).toBe(pixelsInRem(32));
    },
    status: "holds",
  },
];

const rowEntries: GridEntry[] = [
  {
    id: "DataGrid.rows.striped",
    says: "striped marks every other row, from the first with true or odd and from the second with even",
    about: "prop striped",
    fixture: grid(),
    assert: (rendered) => {
      const marked = () => rowsOf(rendered).map((row) => row.hasAttribute("data-striped"));
      expect(marked()).toEqual([false, false, false]);
      rendered.update({ striped: true });
      expect(marked()).toEqual([true, false, true]);
      rendered.update({ striped: "even" });
      expect(marked()).toEqual([false, true, false]);
      rendered.update({ striped: "odd" });
      expect(marked()).toEqual([true, false, true]);
    },
    status: "holds",
  },
  {
    id: "DataGrid.rows.striped-color",
    says: "stripedColor fills the rows that striped marks, and no other",
    about: "prop stripedColor",
    fixture: grid({ striped: true, stripedColor: "salmon" }),
    assert: (rendered) => {
      const fills = rowsOf(rendered).map((row) => computed(row, "background-color"));
      expect(fills[0]).toBe(testColours.salmon);
      expect(fills[1]).not.toBe(testColours.salmon);
    },
    status: "holds",
  },
  {
    id: "DataGrid.rows.striped-variable",
    says: "stripedColor writes --data-grid-striped-color on the root",
    about: "variable --data-grid-striped-color",
    fixture: grid({ stripedColor: "salmon" }),
    assert: ({ root }) => {
      expect(computed(root, "--data-grid-striped-color")).toBe("salmon");
    },
    status: "holds",
  },
  {
    id: "DataGrid.rows.hover",
    says: "highlightOnHover gives each row data-hover, which no row has without it",
    about: "prop highlightOnHover",
    fixture: grid(),
    assert: (rendered) => {
      const marked = () => rowsOf(rendered).map((row) => row.hasAttribute("data-hover"));
      expect(marked()).toEqual([false, false, false]);
      rendered.update({ highlightOnHover: true });
      expect(marked()).toEqual([true, true, true]);
    },
    status: "holds",
  },
  {
    id: "DataGrid.rows.hover-color",
    says: "highlightOnHoverColor writes --data-grid-hover-color on the root",
    about: "prop highlightOnHoverColor",
    fixture: grid({ highlightOnHover: true, highlightOnHoverColor: "salmon" }),
    assert: ({ root }) => {
      expect(computed(root, "--data-grid-hover-color")).toBe("salmon");
    },
    status: "holds",
  },
  {
    id: "DataGrid.rows.hover-variable",
    says: "--data-grid-hover-color is unset until highlightOnHoverColor gives it",
    about: "variable --data-grid-hover-color",
    fixture: grid({ highlightOnHover: true }),
    assert: ({ root }) => {
      expect(computed(root, "--data-grid-hover-color")).toBe("");
    },
    status: "holds",
  },
  {
    id: "DataGrid.rows.own-props",
    says: "getRowProps gives a row attributes, a class and a style beside the grid's own, but cannot replace data-row-id",
    about: "prop getRowProps",
    fixture: grid({
      getRowProps: (row) => ({
        class: "own",
        style: { color: "salmon" },
        title: `Row ${row.id}`,
        "data-row-id": "other",
      }),
    }),
    assert: (rendered) => {
      const [, second] = rowsOf(rendered);
      if (second === undefined) throw new Error("It has no second row.");
      expect(second.title).toBe("Row 1");
      expect(second.dataset.rowId).toBe("1");
      expect(second.classList.contains("own")).toBe(true);
      expect(computed(second, "color")).toBe(testColours.salmon);
    },
    status: "holds",
  },
];

const pressEntries: GridEntry[] = [
  {
    id: "DataGrid.press.row",
    says: "onRowClick runs with the row pressed, after the onClick that getRowProps gives it",
    about: "prop onRowClick",
    fixture: grid({
      getRowProps: () => ({ onClick: recorded("own") }),
      onRowClick: (row) => calls.push(`row ${row.id}`),
    }),
    assert: (rendered) => {
      calls.length = 0;
      cellsOf(rendered)[2]?.click();
      expect(calls).toEqual(["own", "row 1"]);
    },
    status: "holds",
  },
  {
    id: "DataGrid.press.double",
    says: "onRowDoubleClick runs with the row pressed twice",
    about: "prop onRowDoubleClick",
    fixture: grid({ onRowDoubleClick: (row) => calls.push(`twice ${row.id}`) }),
    assert: (rendered) => {
      calls.length = 0;
      cellsOf(rendered)[2]?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
      expect(calls).toEqual(["twice 1"]);
    },
    status: "holds",
  },
  {
    id: "DataGrid.press.cell",
    says: "onCellClick runs with the cell pressed, before onRowClick",
    about: "prop onCellClick",
    fixture: grid({
      onCellClick: (cell) => calls.push(`cell ${cell.column.id}`),
      onRowClick: recorded("row"),
    }),
    assert: (rendered) => {
      calls.length = 0;
      cellsOf(rendered)[3]?.click();
      expect(calls).toEqual(["cell age", "row"]);
    },
    status: "holds",
  },
];

const press = (key: string) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  document.activeElement?.dispatchEvent(event);
  return event.defaultPrevented;
};

const focusedRow = () => (document.activeElement as HTMLElement | null)?.dataset.rowId;

const keyEntries: GridEntry[] = [
  {
    id: "DataGrid.keys.tab-stop",
    says: "one row is a tab stop, the first until another takes focus, and again when that one leaves",
    about: "part tr",
    fixture: grid({
      attributes: { tr: { tabindex: 0 } },
      getRowProps: () => ({ tabindex: 0 }),
    }),
    assert: async (rendered) => {
      const stops = () => rowsOf(rendered).map(({ tabIndex }) => tabIndex);
      expect(stops()).toEqual([0, -1, -1]);
      rowsOf(rendered)[2]?.focus();
      rendered.update({});
      expect(stops()).toEqual([-1, -1, 0]);
      rendered.update({ data: records.slice(1) });
      await expect.poll(stops).toEqual([0, -1]);
    },
    status: "holds",
  },
  {
    id: "DataGrid.keys.move",
    says: "with focus on a row the arrow keys, Home and End move it over the rows with no scroll of the page, and Escape takes it away",
    about: "part tr",
    fixture: grid(),
    assert: (rendered) => {
      rowsOf(rendered)[0]?.focus();
      const reached = ["ArrowDown", "End", "ArrowDown", "ArrowUp", "Home", "ArrowUp"].map((key) => {
        expect(press(key), key).toBe(true);
        return focusedRow();
      });
      expect(reached).toEqual(["1", "2", "2", "1", "0", "0"]);
      expect(press("Escape")).toBe(false);
      expect(focusedRow()).toBeUndefined();
    },
    status: "holds",
  },
  {
    id: "DataGrid.keys.enter",
    says: "Enter on a row runs onRowClick with it, after the onKeyDown that getRowProps gives it",
    about: "prop onRowClick",
    fixture: grid({
      getRowProps: () => ({ onKeyDown: recorded("own") }),
      onRowClick: (row, { type }) => calls.push(`row ${row.id} ${type}`),
    }),
    assert: (rendered) => {
      calls.length = 0;
      rowsOf(rendered)[1]?.focus();
      press("Enter");
      expect(calls).toEqual(["own", "row 1 keydown"]);
    },
    status: "holds",
  },
];

const layoutEntries: GridEntry[] = [
  {
    id: "DataGrid.layout.fixed",
    says: "with tableLayout fixed each column but the last is as wide as its size, and with auto the content sets them",
    about: "prop tableLayout",
    fixture: grid(),
    assert: (rendered) => {
      const width = () => Math.round(firstCell(rendered).getBoundingClientRect().width);
      expect(width()).toBe(200);
      rendered.update({ tableLayout: "auto" });
      expect(width()).not.toBe(200);
    },
    status: "holds",
  },
  {
    id: "DataGrid.layout.sizes",
    says: "size sets the height of a row, and it is sm by default",
    about: "prop size",
    fixture: grid(),
    assert: (rendered) => {
      const second = () => {
        const [, row] = rowsOf(rendered);
        return row === undefined ? Number.NaN : heightOf(row);
      };
      expect(rendered.root.dataset.size).toBe("sm");
      expect(second()).toBe(32);
      for (const [size, height] of [
        ["xs", 28],
        ["md", 36],
        ["lg", 44],
        ["xl", 52],
      ] as const) {
        rendered.update({ size });
        expect(second(), size).toBe(height);
      }
    },
    status: "holds",
  },
  {
    id: "DataGrid.layout.text-overflow",
    says: "text wider than its cell ends in an ellipsis, is cut with clip and wraps with wrap",
    about: "prop textOverflow",
    fixture: grid(),
    assert: (rendered) => {
      const look = () =>
        ["text-overflow", "white-space"].map((property) => computed(firstCell(rendered), property));
      expect(look()).toEqual(["ellipsis", "nowrap"]);
      rendered.update({ textOverflow: "clip" });
      expect(look()).toEqual(["clip", "nowrap"]);
      rendered.update({ textOverflow: "wrap" });
      expect(look()[1]).toBe("normal");
    },
    status: "holds",
  },
  {
    id: "DataGrid.layout.tabular-nums",
    says: "tabularNums gives the digits one width",
    about: "prop tabularNums",
    fixture: grid(),
    assert: (rendered) => {
      const digits = () => computed(firstCell(rendered), "font-variant-numeric");
      expect(digits()).toBe("normal");
      rendered.update({ tabularNums: true });
      expect(digits()).toBe("tabular-nums");
    },
    status: "holds",
  },
  {
    id: "DataGrid.layout.height",
    says: "height sets how tall the part that scrolls is",
    about: "prop height",
    fixture: grid({ height: 60 }),
    assert: ({ at }) => {
      expect(heightOf(at({ part: "scrollContainer" }))).toBe(60);
    },
    status: "holds",
  },
  {
    id: "DataGrid.layout.height-variable",
    says: "height writes --data-grid-height on the root",
    about: "variable --data-grid-height",
    fixture: grid({ height: 160 }),
    assert: ({ root }) => {
      expect(computed(root, "--data-grid-height")).toBe(pixelsInRem(160));
    },
    status: "holds",
  },
  {
    id: "DataGrid.layout.min-height",
    says: "minHeight keeps the part that scrolls at least that tall",
    about: "prop minHeight",
    fixture: grid({ minHeight: 400 }),
    assert: ({ at }) => {
      expect(heightOf(at({ part: "scrollContainer" }))).toBe(400);
    },
    status: "holds",
  },
  {
    id: "DataGrid.layout.min-height-variable",
    says: "minHeight writes --data-grid-min-height on the root",
    about: "variable --data-grid-min-height",
    fixture: grid({ minHeight: 160 }),
    assert: ({ root }) => {
      expect(computed(root, "--data-grid-min-height")).toBe(pixelsInRem(160));
    },
    status: "holds",
  },
  {
    id: "DataGrid.layout.scroll-area",
    says: "withScrollArea={false} leaves out the ScrollArea and keeps the part that scrolls",
    about: "prop withScrollArea",
    fixture: grid({ height: 60 }),
    assert: ({ container, at, update }) => {
      const viewports = () => container.querySelectorAll(".osechi-ScrollArea-viewport").length;
      expect(viewports()).toBe(1);
      update({ withScrollArea: false });
      expect(viewports()).toBe(0);
      expect(heightOf(at({ part: "scrollContainer" }))).toBe(60);
      expect(computed(at({ part: "scrollContainer" }), "overflow-y")).toBe("auto");
    },
    status: "holds",
  },
  {
    id: "DataGrid.layout.scroll-area-props",
    says: "scrollAreaProps reach the ScrollArea in the part that scrolls",
    about: "prop scrollAreaProps",
    fixture: grid({ scrollAreaProps: { class: "own", type: "always" } }),
    assert: ({ at }) => {
      const area = at({ part: "scrollContainer" }).firstElementChild;
      expect(area?.classList.contains("own")).toBe(true);
      expect(area?.classList.contains("osechi-ScrollArea-root")).toBe(true);
    },
    status: "holds",
  },
  {
    id: "DataGrid.layout.align",
    says: "meta.align of a column aligns its header and its cells",
    about: "part td",
    fixture: grid(),
    assert: (rendered) => {
      const aligned = (elements: readonly HTMLElement[]) =>
        elements.slice(0, 2).map((element) => computed(element, "text-align"));
      expect(aligned(rendered.all({ part: "th" }))).toEqual(["start", "end"]);
      expect(aligned(cellsOf(rendered))).toEqual(["start", "end"]);
    },
    status: "holds",
  },
];

export const dataGridSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "DataGrid",
      reference,
      fixture: untyped,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("DataGrid", untyped),
    ...contentEntries,
    ...lineEntries,
    ...rowEntries,
    ...pressEntries,
    ...keyEntries,
    ...layoutEntries,
  ],
};
