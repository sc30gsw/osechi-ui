import { Portal } from "@solidjs/web";
import { createSignal, flush, merge } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type {
  DataGridExpanded,
  DataGridOptions,
  DataGridProps,
  DataGridStore,
} from "#/src/index.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

await builtStylesheetLoaded();

type Unit = { id: string; name: string; staff: number; units?: readonly Unit[] };

const column = createDataGridColumnHelper<Unit>();
const columns = column.columns([
  column.accessor("name", { header: "Name", size: 200, enableSorting: true }),
  column.accessor("staff", { header: "Staff", size: 100 }),
]);

const company: readonly Unit[] = [
  {
    id: "sales",
    name: "Sales",
    staff: 9,
    units: [
      { id: "east", name: "East", staff: 4, units: [{ id: "kobe", name: "Kobe", staff: 2 }] },
      { id: "west", name: "West", staff: 5 },
    ],
  },
  { id: "law", name: "Law", staff: 2 },
  { id: "tech", name: "Tech", staff: 7, units: [{ id: "web", name: "Web", staff: 3 }] },
];

const tree: Partial<DataGridOptions<Unit>> = { getSubRows: ({ units }) => units };

function renderGrid(
  options: Partial<DataGridOptions<Unit>> = {},
  props: Omit<DataGridProps<Unit>, "store"> = {},
) {
  const [given, give] = createSignal(options);
  let store!: DataGridStore<Unit>;
  const view = drawn(() => {
    const Grid = () => {
      const own = { data: company, columns, getRowId: ({ id }: Unit) => id };
      store = createDataGrid<Unit>(merge(own, given) as DataGridOptions<Unit>);
      return <DataGrid<Unit> store={store} {...props} />;
    };
    return <Grid />;
  }, 400);
  const all = (selector: string) => [...view.host.querySelectorAll<HTMLElement>(selector)];
  const one = (selector: string) => {
    const [found] = all(selector);
    if (!found) throw new Error(`Nothing on the page matches ${selector}.`);
    return found;
  };
  return {
    ...view,
    all,
    give,
    one,
    store,
    rows: () => all("tr[data-row-id]").map(({ dataset }) => dataset["rowId"]),
    toggleOf: (id: string) => one(`[data-row-id="${id}"] button[aria-expanded]`),
  };
}

const panel: DataGridProps<Unit>["renderExpandedRow"] = (open) => (
  <p class="panel">
    More about {open.row.original.name} <button type="button">Edit</button>
  </p>
);

test("rows can open once an option asks for it, unless it says no", () => {
  const { give, store } = renderGrid();
  const can = (options: Partial<DataGridOptions<Unit>>) => {
    give(options);
    flush();
    return [store.withRowExpansion, store.withTreeData];
  };
  expect(can({})).toEqual([false, false]);
  expect(can({ expanded: {} })).toEqual([true, false]);
  expect(can({ onExpandedChange: () => undefined })).toEqual([true, false]);
  expect(can(tree)).toEqual([true, true]);
  expect(can({ ...tree, withRowExpansion: false })).toEqual([false, true]);
});

test("the button of a row shows a panel over every column and hides it again", async () => {
  const { all, one, toggleOf } = renderGrid(
    { withRowExpansion: true, withRowNumbers: true },
    { renderExpandedRow: panel },
  );
  const toggle = toggleOf("law");
  expect(toggle).toHaveAccessibleName("Expand row");
  await userEvent.click(toggle);
  expect(toggle).toHaveAccessibleName("Collapse row");
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  const row = one("[data-expanded-row]");
  expect(row.previousElementSibling).toBe(one('[data-row-id="law"]'));
  expect(row).toHaveTextContent("More about Law Edit");
  expect([...row.querySelectorAll("td")].map(({ colSpan }) => colSpan)).toEqual([1, 1, 2]);
  await userEvent.click(toggle);
  expect(all("[data-expanded-row]")).toHaveLength(0);
});

test("a panel that stays open keeps its elements while another row opens", async () => {
  const { one, toggleOf } = renderGrid({ withRowExpansion: true }, { renderExpandedRow: panel });
  await userEvent.click(toggleOf("law"));
  const kept = one(".panel");
  await userEvent.click(toggleOf("sales"));
  expect(one('[data-row-id="law"] + tr .panel')).toBe(kept);
});

test("getRowCanExpand leaves a row without a button, also while every row is open", () => {
  const { all, rows } = renderGrid(
    { expanded: true, getRowCanExpand: (row) => row.id !== "law" },
    { renderExpandedRow: panel },
  );
  expect(rows()).toEqual(["sales", "law", "tech"]);
  expect(all("button[aria-expanded]")).toHaveLength(2);
  expect(all("[data-expanded-row]")).toHaveLength(2);
});

test("Enter opens a row that has focus, and a click does so with expandOnRowClick", async () => {
  const onRowClick = vi.fn();
  const byKey = renderGrid({ withRowExpansion: true }, { onRowClick, renderExpandedRow: panel });
  await userEvent.click(byKey.one('[data-row-id="sales"] [data-column-id="name"]'));
  expect(byKey.all("[data-expanded-row]")).toHaveLength(0);
  byKey.one('[data-row-id="sales"]').focus();
  await userEvent.keyboard("{Enter}");
  expect(byKey.all("[data-expanded-row]")).toHaveLength(1);
  expect(onRowClick).toHaveBeenCalledTimes(2);

  const byClick = renderGrid(
    { withRowExpansion: true },
    { expandOnRowClick: true, renderExpandedRow: panel },
  );
  await userEvent.click(byClick.one('[data-row-id="sales"] [data-column-id="name"]'));
  expect(byClick.all("[data-expanded-row]")).toHaveLength(1);
  await userEvent.click(byClick.one(".panel"));
  expect(byClick.all("[data-expanded-row]")).toHaveLength(1);
  await userEvent.click(byClick.toggleOf("sales"));
  expect(byClick.all("[data-expanded-row]")).toHaveLength(0);
});

test("the app holds the open rows, and a press only asks for others", async () => {
  const asked = vi.fn<(next: DataGridExpanded) => void>();
  const { all, give, store, toggleOf } = renderGrid(
    {
      expanded: { law: true },
      onExpandedChange: (next) => asked(typeof next === "function" ? next({ law: true }) : next),
    },
    { renderExpandedRow: panel },
  );
  await userEvent.click(toggleOf("sales"));
  expect(all("[data-expanded-row]")).toHaveLength(1);
  expect(asked).toHaveBeenLastCalledWith({ law: true, sales: true });
  give({ expanded: { sales: true, tech: true } });
  flush();
  expect(store.expanded).toEqual({ sales: true, tech: true });
  expect(all("[data-expanded-row]")).toHaveLength(2);
});

test("a tree shows the rows under an open row, a step further in", async () => {
  const { all, one, rows, toggleOf } = renderGrid(tree);
  expect(rows()).toEqual(["sales", "law", "tech"]);
  expect(all("button[aria-expanded]")).toHaveLength(2);
  await userEvent.click(toggleOf("sales"));
  await userEvent.click(toggleOf("east"));
  expect(rows()).toEqual(["sales", "east", "kobe", "west", "law", "tech"]);
  const startOf = (id: string) =>
    one(`[data-row-id="${id}"] .osechi-DataGrid-treeLabel`).getBoundingClientRect().left;
  expect(startOf("east") - startOf("sales")).toBeCloseTo(20, 0);
  expect(startOf("kobe") - startOf("sales")).toBeCloseTo(40, 0);
  expect(startOf("law")).toBeCloseTo(startOf("sales"), 0);
  await userEvent.click(toggleOf("sales"));
  expect(rows()).toEqual(["sales", "law", "tech"]);
});

test("the lines of a tree join each row to the last one under it, and can be left out", () => {
  const linesOf = ({ one }: ReturnType<typeof renderGrid>, id: string) =>
    [...one(`[data-row-id="${id}"]`).querySelectorAll<HTMLElement>("[data-line]")].map(
      ({ dataset }) => dataset["line"],
    );
  const withLines = renderGrid({ ...tree, expanded: true });
  expect(linesOf(withLines, "sales")).toEqual([]);
  expect(linesOf(withLines, "east")).toEqual(["branch"]);
  expect(linesOf(withLines, "kobe")).toEqual(["through", "end"]);
  expect(linesOf(withLines, "west")).toEqual(["end"]);
  expect(linesOf(withLines, "web")).toEqual(["end"]);
  const without = renderGrid({ ...tree, expanded: true }, { withTreeLines: false });
  expect(linesOf(without, "kobe")).toEqual([]);
});

test("the lines of a tree join only rows of one section, whichever of them are pinned", () => {
  const linesIn = (top: readonly string[]) => {
    const { all } = renderGrid({
      ...tree,
      expanded: true,
      rowPinning: { top: [...top], bottom: [] },
    });
    return Object.fromEntries(
      all("[data-row-id]").map((row) => [
        row.dataset["rowId"],
        [...row.querySelectorAll<HTMLElement>("[data-line]")].map(({ dataset }) => dataset["line"]),
      ]),
    );
  };
  expect(linesIn(["tech"])).toMatchObject({ web: ["none"], west: ["end"] });
  expect(linesIn(["west"])).toMatchObject({
    east: ["end"],
    kobe: ["none", "end"],
    west: ["none"],
  });
  expect(linesIn(["east"])).toMatchObject({ kobe: ["none", "none"], west: ["end"] });
});

test("a control at the top of a tall panel comes out from under the header", async () => {
  const { one } = renderGrid(
    { expanded: { sales: true } },
    {
      height: 200,
      stickyHeader: true,
      renderExpandedRow: () => (
        <div style={{ height: "500px" }}>
          <button type="button">First</button>
          <button type="button" style={{ display: "block", "margin-top": "250px" }}>
            Second
          </button>
        </div>
      ),
    },
  );
  const [first, second] = [...one("[data-expanded-row]").querySelectorAll("button")];
  second?.focus();
  const viewport = one(".osechi-DataGrid-scrollContainer");
  const scroller = [viewport, ...viewport.querySelectorAll<HTMLElement>("*")].find(
    (element) => element.scrollHeight > element.clientHeight && element.contains(one("table")),
  );
  const under = () =>
    (first?.getBoundingClientRect().top ?? 0) - one("thead").getBoundingClientRect().top;
  scroller?.scrollBy({ top: under() });
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(first);
  expect(first?.getBoundingClientRect().top).toBeGreaterThanOrEqual(
    one("thead").getBoundingClientRect().bottom,
  );
  expect(first?.style.scrollMarginBlock).toBe("");
});

test("a sort moves the lines of a tree with its rows", () => {
  const { all, rows } = renderGrid({
    ...tree,
    expanded: true,
    sorting: [{ id: "name", desc: true }],
  });
  expect(rows()).toEqual(["tech", "web", "sales", "west", "east", "kobe", "law"]);
  expect(all("[data-line]").map(({ dataset }) => dataset["line"])).toEqual([
    "end",
    "branch",
    "end",
    "none",
    "end",
  ]);
});

test("the rows under an open row count for the page, unless paginateExpandedRows is false", () => {
  const paged = { ...tree, expanded: true, pageSize: 2, withRowNumbers: true } as const;
  const counted = renderGrid(paged);
  expect(counted.rows()).toEqual(["sales", "east"]);
  counted.store.table.nextPage();
  flush();
  const numbers = (view: ReturnType<typeof renderGrid>) =>
    view.all("td[data-utility='rowNumber']").map(({ textContent }) => textContent);
  expect(counted.rows()).toEqual(["kobe", "west"]);
  expect(numbers(counted)).toEqual(["3", "4"]);

  const kept = renderGrid({ ...paged, paginateExpandedRows: false });
  expect(kept.rows()).toEqual(["sales", "east", "kobe", "west", "law"]);
  kept.store.table.nextPage();
  flush();
  expect(kept.rows()).toEqual(["tech", "web"]);
  expect(numbers(kept)).toEqual(["6", "7"]);
});

test("a tree shows no panel and keeps no column for the buttons", () => {
  const { all } = renderGrid({ ...tree, expanded: true }, { renderExpandedRow: panel });
  expect(all("[data-expanded-row], [data-utility]")).toHaveLength(0);
});

test("withTintedExpandedRows fills an open row and its panel, with no line between them", () => {
  const { one } = renderGrid(
    { expanded: { law: true } },
    { renderExpandedRow: panel, withTintedExpandedRows: true },
  );
  const fillOf = (selector: string) => getComputedStyle(one(selector)).backgroundColor;
  expect(fillOf("[data-expanded-row]")).toBe(fillOf('[data-row-id="law"]'));
  expect(fillOf("[data-expanded-row]")).not.toBe(fillOf('[data-row-id="sales"]'));
  expect(getComputedStyle(one("[data-expanded-row] td")).borderTopWidth).toBe("0px");
});

test("labels name the buttons", async () => {
  const { toggleOf } = renderGrid(tree, { labels: { expandRow: "開く", collapseRow: "閉じる" } });
  expect(toggleOf("sales")).toHaveAccessibleName("開く");
  await userEvent.click(toggleOf("sales"));
  expect(toggleOf("sales")).toHaveAccessibleName("閉じる");
});

test("a change of the record of an open row keeps the panel and the focus in it", async () => {
  const { give, one } = renderGrid({ expanded: { law: true } }, { renderExpandedRow: panel });
  const button = one(".panel button");
  button.focus();
  give({
    expanded: { law: true },
    data: company.map((unit) => (unit.id === "law" ? { ...unit, name: "Lawyers" } : unit)),
  });
  await expect.poll(() => one(".panel").textContent).toContain("Lawyers");
  expect(one(".panel button")).toBe(button);
  expect(document.activeElement).toBe(button);
});

test("a tree whose rows may not open shows no button, and a closed row none of its own", () => {
  const closed = renderGrid({ ...tree, expanded: true, withRowExpansion: false });
  expect(closed.all("button[aria-expanded]")).toHaveLength(0);
  expect(closed.rows()).toEqual(["sales", "law", "tech"]);
  const partly = renderGrid({
    ...tree,
    expanded: true,
    getRowCanExpand: (row) => row.id !== "sales" && row.subRows.length > 0,
  });
  expect(partly.rows()).toEqual(["sales", "law", "tech", "web"]);
});

test.each([
  { name: "without pages", pages: {} },
  {
    name: "with children off the count of the page",
    pages: { pageSize: 2, paginateExpandedRows: false },
  },
])("the rows under a row leave and come back as it may open or not, $name", ({ pages }) => {
  const [allowed, allow] = createSignal(true);
  const { rows } = renderGrid({
    ...tree,
    ...pages,
    expanded: { sales: true },
    getRowCanExpand: () => allowed(),
  });
  const open = rows();
  expect(open).toContain("east");
  allow(false);
  flush();
  expect(rows()).not.toContain("east");
  allow(true);
  flush();
  expect(rows()).toEqual(open);
});

test("a tree has no handles that move its rows", () => {
  const { all, store } = renderGrid({ ...tree, onRowOrderChange: () => undefined });
  expect(store.withRowReorder).toBe(false);
  expect(all("[data-utility]")).toHaveLength(0);
});

test("with expandOnRowClick a click on an option or outside the row opens nothing, and one in an editable page opens", async () => {
  const { all, host, one } = renderGrid(
    {
      columns: [
        column.accessor("name", {
          header: "Name",
          cell: () => (
            <>
              <div role="option" aria-selected="false">
                Pick
              </div>
              <Portal>
                <p class="away">Away</p>
              </Portal>
              <p>Text</p>
            </>
          ),
        }),
      ],
      withRowExpansion: true,
    },
    { expandOnRowClick: true, renderExpandedRow: panel },
  );
  await userEvent.click(one('[role="option"]'));
  document.querySelector<HTMLElement>(".away")?.click();
  flush();
  expect(all("[data-expanded-row]")).toHaveLength(0);
  host.setAttribute("contenteditable", "true");
  one("td p").click();
  flush();
  expect(all("[data-expanded-row]")).toHaveLength(1);
});

test("getSubRows in tableOptions makes a tree too", () => {
  const { all, store } = renderGrid({
    tableOptions: tree as DataGridOptions<Unit>["tableOptions"],
  });
  expect(store.withTreeData).toBe(true);
  expect(all("[data-utility]")).toHaveLength(0);
});

test("a range with Shift takes only the rows between, in a tree without pages", async () => {
  const { all, one, store } = renderGrid({
    ...tree,
    enableSubRowSelection: false,
    expanded: true,
    paginateExpandedRows: false,
    withRowSelection: true,
  });
  const boxOf = (id: string) => one(`[data-row-id="${id}"] input`);
  await userEvent.click(boxOf("sales"));
  await userEvent.click(boxOf("east"), { modifiers: ["Shift"] });
  expect(Object.keys(store.rowSelection)).toEqual(["sales", "east"]);
  expect(all("tr[data-selected]")).toHaveLength(2);
});

test("a range does not start at a pinned row that went with its closed parent", async () => {
  const { one, store, toggleOf } = renderGrid({
    ...tree,
    enableSubRowSelection: false,
    tableOptions: {
      initialState: { expanded: { sales: true }, rowPinning: { top: ["east"], bottom: [] } },
    },
    withRowPinning: true,
    withRowSelection: true,
  });
  await userEvent.click(one('[data-row-id="east"] input'));
  await userEvent.click(toggleOf("sales"));
  await userEvent.click(one('[data-row-id="law"] input'), { modifiers: ["Shift"] });
  expect(Object.keys(store.rowSelection)).toEqual(["east", "law"]);
});

test("a click on a control in a row, or one that adds to the selection, does not open it", async () => {
  const withControl = column.columns([
    column.display({ id: "edit", header: "Edit", cell: () => <button type="button">Edit</button> }),
    column.accessor("name", { header: "Name", size: 200 }),
  ]);
  const { all, one, store } = renderGrid(
    { columns: withControl, withRowExpansion: true, withRowSelection: true },
    { expandOnRowClick: true, renderExpandedRow: panel, selectOnRowClick: true },
  );
  await userEvent.click(one('[data-row-id="law"] [data-column-id="edit"] button'));
  await userEvent.click(one('[data-row-id="tech"] [data-column-id="name"]'), {
    modifiers: ["ControlOrMeta"],
  });
  expect(store.rowSelection["tech"]).toBe(true);
  expect(all("[data-expanded-row]")).toHaveLength(0);
});

test("a tinted row that is pinned over the others has no line before its panel", () => {
  const view = (withTintedExpandedRows: boolean) =>
    renderGrid(
      { expanded: { law: true }, rowPinning: { top: ["law"], bottom: [] } },
      { renderExpandedRow: panel, withTintedExpandedRows },
    );
  const lines = ({ one }: ReturnType<typeof renderGrid>) => [
    getComputedStyle(one('[data-row-id="law"] td')).borderBottomWidth,
    getComputedStyle(one("[data-expanded-row] td")).borderTopWidth,
  ];
  expect(lines(view(true))).toEqual(["0px", "0px"]);
  expect(lines(view(false))).toEqual(["1px", "0px"]);
});

test("the button of a tree stays in its row and in its cell", () => {
  const { all, one, toggleOf } = renderGrid({
    ...tree,
    columnSizing: { name: 40, staff: 200 },
    expanded: true,
  });
  const row = one('[data-row-id="kobe"]').getBoundingClientRect();
  const under = document.elementFromPoint(row.left + 60, row.top + row.height / 2);
  expect(under?.closest("td")?.dataset["columnId"]).toBe("staff");
  const sales = one('[data-row-id="sales"]').getBoundingClientRect();
  const middle = toggleOf("sales").getBoundingClientRect();
  const atTheFoot = document.elementFromPoint(middle.left + middle.width / 2, sales.bottom - 1);
  expect(atTheFoot?.closest("tr")?.dataset["rowId"]).toBe("sales");
  expect(all("[data-tree-cell]").length).toBeGreaterThan(0);
});
