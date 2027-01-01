import { createMemo, createSignal, createStore, flush, Loading, merge } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type { DataGridOptions, DataGridProps, DataGridSorting } from "#/src/index.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";
import { focusSettled } from "#/tests/support/harness.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

await builtStylesheetLoaded();

type Person = { id: string; name: string; age: number; team: string };

const column = createDataGridColumnHelper<Person>();
const columns = column.columns([
  column.accessor("name", { header: "Name", enableSorting: true, size: 150 }),
  column.accessor("age", {
    header: "Age",
    enableSorting: true,
    size: 150,
    meta: { align: "end" },
  }),
  column.accessor("team", { header: "Team" }),
]);
const people: readonly Person[] = [
  { id: "a", name: "Cy", age: 30, team: "x" },
  { id: "b", name: "Ada", age: 25, team: "y" },
  { id: "c", name: "Bo", age: 25, team: "x" },
];

function gridOf(
  props: Partial<DataGridProps<Person>> = {},
  options: Partial<DataGridOptions<Person>> = {},
) {
  const page = drawn(() => {
    const getRowId = ({ id }: Person) => id;
    const store = createDataGrid<Person>(merge({ data: people, columns, getRowId }, options));
    return <DataGrid<Person> store={store} withScrollArea={false} {...props} />;
  });
  const header = (id: string) => page.the(`th[data-column-id="${id}"]`);
  const button = (id: string) => page.the(`th[data-column-id="${id}"] button`);
  const press = (id: string) => {
    button(id).click();
    flush();
  };
  const icon = (id: string) => page.the(`th[data-column-id="${id}"] .osechi-DataGrid-sortIcon`);
  const row = (id: string) => page.the(`tr[data-row-id="${id}"]`);
  const order = () =>
    page
      .all("tbody tr")
      .map(({ dataset }) => dataset.rowId)
      .join("");
  const sorts = () => page.all("th").map((each) => each.getAttribute("aria-sort"));
  return { ...page, button, header, icon, order, press, row, sorts };
}

const pressKeys = async (keys: string) => {
  await userEvent.keyboard(keys);
  flush();
};

test("a press on a header sorts the rows, and the header says how", () => {
  const { header, order, press, sorts } = gridOf();
  expect(sorts()).toEqual(["none", "none", null]);
  press("name");
  expect([order(), sorts()]).toEqual(["bca", ["ascending", "none", null]]);
  expect(header("name").hasAttribute("data-sort-asc")).toBe(true);
  press("name");
  expect([order(), sorts()]).toEqual(["acb", ["descending", "none", null]]);
  expect(header("name").hasAttribute("data-sort-desc")).toBe(true);
  press("name");
  expect([order(), sorts()]).toEqual(["abc", ["none", "none", null]]);
});

test("the headers become buttons and back as sorting is turned on and off", () => {
  const [on, turn] = createSignal(false);
  const { all, order, sorts } = gridOf(
    {},
    {
      get withSorting() {
        return on();
      },
      sorting: [{ id: "name", desc: false }],
    },
  );
  expect([all("th button").length, order(), sorts()]).toEqual([0, "abc", [null, null, null]]);
  turn(true);
  flush();
  expect([all("th button").length, order()]).toEqual([2, "bca"]);
});

test("neither a group's header nor the empty one over a column sorts", () => {
  const [name, ...rest] = columns;
  const grouped = [name, column.group({ id: "more", header: "More", columns: rest })];
  const { all } = gridOf({}, { columns: grouped as typeof columns });
  expect(all("tr:first-child th button")).toHaveLength(0);
  expect(all("tr:first-child th").map((each) => each.getAttribute("aria-sort"))).toEqual([
    null,
    null,
  ]);
  expect(all("tr:last-child th button")).toHaveLength(2);
});

test("the whole header is the area of its button", () => {
  const { button, header } = gridOf();
  const { left, right, top, bottom } = header("name").getBoundingClientRect();
  const middle = { x: (left + right) / 2, y: (top + bottom) / 2 };
  for (const [x, y] of [
    [left + 1, middle.y],
    [right - 1, middle.y],
    [middle.x, top + 1],
    [middle.x, bottom - 1],
  ] as const) {
    expect(document.elementFromPoint(x, y)?.closest("button")).toBe(button("name"));
  }
});

test("Shift with a click and with Enter or Space adds a column to the sorting, though the click of a key tells no Shift in Firefox", async () => {
  const { button, order, sorts } = gridOf();
  button("age").focus();
  await pressKeys("{Enter}{Enter}");
  expect([order(), sorts()]).toEqual(["bca", ["none", "ascending", null]]);
  button("name").focus();
  await pressKeys("{Shift>}{Enter}{/Shift}");
  expect([order(), sorts()]).toEqual(["bca", ["ascending", "ascending", null]]);
  await pressKeys("{Shift>} {/Shift}");
  expect([order(), sorts()]).toEqual(["cba", ["descending", "ascending", null]]);
  await userEvent.click(button("name"), { modifiers: ["Shift"] });
  flush();
  expect(sorts()).toEqual(["none", "ascending", null]);
});

test("the icon of no sort shows with the pointer or the keyboard on its header, or always", async () => {
  const { button, icon, press, the } = gridOf();
  const shown = (id: string) => getComputedStyle(icon(id)).opacity;
  await userEvent.unhover(the("table"));
  expect([shown("name"), shown("age")]).toEqual(["0", "0"]);
  await userEvent.hover(button("name"));
  expect([shown("name"), shown("age")]).toEqual(["1", "0"]);
  await userEvent.unhover(button("name"));
  button("name").focus();
  await pressKeys("{Tab}");
  expect([document.activeElement, shown("age")]).toEqual([button("age"), "1"]);
  press("name");
  expect(shown("name")).toBe("1");
  const always = gridOf({ sortIndicator: "always" });
  expect(getComputedStyle(always.icon("name")).opacity).toBe("1");
});

test("the icons of the app stand in place of the grid's, and the sorted one turns over", async () => {
  const { icon, press } = gridOf({ sortedIcon: () => <b>sorted</b>, unsortedIcon: "unsorted" });
  const turned = () => getComputedStyle(icon("name")).transform;
  expect([icon("name").textContent, icon("age").textContent]).toEqual(["unsorted", "unsorted"]);
  await userEvent.click(icon("age"), { modifiers: ["Shift"] });
  await userEvent.click(icon("name"), { modifiers: ["Shift"] });
  flush();
  expect([icon("name").textContent, icon("age").textContent]).toEqual(["sorted", "sorted"]);
  await expect.poll(turned).toMatch(/^matrix\(-1, .*, -1, 0, 0\)$/u);
  press("name");
  await expect.poll(turned).toBe("none");
});

test("a header keeps focus and its element while its button sorts", async () => {
  const { button } = gridOf();
  const before = button("name");
  before.focus();
  await pressKeys("{Enter}{Enter}{Enter}");
  expect(button("name")).toBe(before);
  expect(document.activeElement).toBe(before);
});

test("a record that changes moves its row with its elements", () => {
  const [data, setData] = createStore<Person[]>(people.map((person) => ({ ...person })));
  const { order, press, row } = gridOf({}, { data });
  press("name");
  const [moved, stayed] = [row("a"), row("b")];
  setData((draft) => {
    const first = draft[0];
    if (first) first.name = "Aa";
  });
  flush();
  expect(order()).toBe("abc");
  expect([row("a"), row("b")]).toEqual([moved, stayed]);
});

test("the row with focus keeps it when the app sorts and the row moves", async () => {
  const [sorting, sort] = createSignal<DataGridSorting>([]);
  const { order, row } = gridOf(
    {},
    {
      get sorting() {
        return sorting();
      },
    },
  );
  for (const id of ["a", "b", "c"]) {
    row(id).focus();
    for (const desc of [false, true]) {
      sort([{ id: "name", desc }]);
      flush();
      await focusSettled();
      expect([order(), document.activeElement]).toEqual([desc ? "acb" : "bca", row(id)]);
    }
    sort([]);
    flush();
    await focusSettled();
    expect(document.activeElement).toBe(row(id));
  }
});

test("a control in a cell keeps focus when a change of the records moves its row", async () => {
  const [data, setData] = createSignal(people);
  const withControl = column.columns([
    column.accessor("name", {
      enableSorting: true,
      cell: (cell) => <input aria-label={cell.row.id} />,
    }),
  ]);
  const { order, press, the } = gridOf({}, { data, columns: withControl });
  press("name");
  const input = the('input[aria-label="b"]');
  input.focus();
  setData(people.map((person) => (person.id === "b" ? { ...person, name: "Zoe" } : person)));
  flush();
  await focusSettled();
  expect([order(), document.activeElement]).toEqual(["cab", input]);
});

test("a click of the pointer does not take the Shift of a key that pressed nothing", async () => {
  const { button, sorts } = gridOf();
  button("age").focus();
  await pressKeys("{Shift>}[Space>]");
  button("name").focus();
  await pressKeys("[/Space]{/Shift}");
  await userEvent.click(button("name"));
  await userEvent.click(button("age"));
  flush();
  expect(sorts()).toEqual(["none", "descending", null]);
});

test("a row that loses focus while its sort waits for the page does not get it back", async () => {
  const { promise, resolve } = Promise.withResolvers<void>();
  const [sorting, sort] = createSignal<DataGridSorting>([]);
  const Waits = () => {
    const asked = createMemo(async () => {
      const count = sorting().length;
      if (count > 0) await promise;
      return count;
    });
    return <p>{asked()}</p>;
  };
  const { order, row } = gridOf(
    {},
    {
      columns: column.columns([
        ...columns,
        column.display({
          id: "waits",
          header: () => (
            <Loading fallback="…">
              <Waits />
            </Loading>
          ),
        }),
      ]),
      get sorting() {
        return sorting();
      },
    },
  );
  await expect.poll(order).toBe("abc");
  row("a").focus();
  sort([{ id: "name", desc: false }]);
  flush();
  expect(order()).toBe("abc");
  row("a").blur();
  resolve();
  await expect.poll(order).toBe("bca");
  await focusSettled();
  expect(document.activeElement).toBe(document.body);
});

test("a control in a shadow root keeps focus when its row moves", async () => {
  const [sorting, sort] = createSignal<DataGridSorting>([]);
  const withShadow = column.columns([
    column.accessor("name", {
      enableSorting: true,
      cell: () => (
        <span
          ref={(host) => {
            host.attachShadow({ mode: "open" }).innerHTML = "<input>";
          }}
        />
      ),
    }),
  ]);
  const { row } = gridOf(
    {},
    {
      columns: withShadow,
      get sorting() {
        return sorting();
      },
    },
  );
  for (const id of ["a", "b", "c"]) {
    const input = row(id).querySelector("span")?.shadowRoot?.querySelector("input");
    input?.focus();
    for (const desc of [false, true]) {
      sort([{ id: "name", desc }]);
      flush();
      await focusSettled();
      expect(input?.matches(":focus"), `${id} ${desc}`).toBe(true);
    }
  }
});

test("a row in the page of a frame keeps focus when it moves", async () => {
  const [sorting, sort] = createSignal<DataGridSorting>([]);
  const { host, row } = gridOf(
    {},
    {
      get sorting() {
        return sorting();
      },
    },
  );
  const rows = ["a", "b", "c"].map((id) => row(id));
  const frame = document.createElement("iframe");
  document.body.append(frame);
  onTestFinished(() => frame.remove());
  const page = frame.contentDocument;
  page?.body.append(host);
  for (const each of rows) {
    each.focus();
    for (const desc of [false, true]) {
      sort([{ id: "name", desc }]);
      flush();
      await focusSettled();
      expect(page?.activeElement, `${each.dataset.rowId} ${desc}`).toBe(each);
    }
  }
});

test("a control in a header that does not sort keeps the room of its focus ring", () => {
  const withControl = column.columns([
    column.display({ id: "all", header: () => <button type="button">All</button> }),
  ]);
  const { the } = gridOf({}, { columns: withControl });
  const label = the(".osechi-DataGrid-headerLabel").getBoundingClientRect();
  const control = the("th button").getBoundingClientRect();
  expect(getComputedStyle(the(".osechi-DataGrid-headerCell")).overflowY).toBe("visible");
  expect(control.left - label.left).toBeGreaterThanOrEqual(5);
  expect(control.top - label.top).toBeGreaterThanOrEqual(5);
});

test("a server sorts the records that the grid then shows", async () => {
  const fetched = async (by: DataGridSorting) => {
    await Promise.resolve();
    return by.length === 0 ? people : people.toReversed();
  };
  const { all, the } = drawn(() => {
    const [sorting, setSorting] = createSignal<DataGridSorting>([]);
    const data = createMemo(() => fetched(sorting()));
    const store = createDataGrid<Person>({
      data,
      columns,
      getRowId: ({ id }) => id,
      manualSorting: true,
      onSortingChange: setSorting,
      get sorting() {
        return sorting();
      },
    });
    return (
      <Loading fallback="Loading">
        <DataGrid<Person> store={store} />
      </Loading>
    );
  });
  const order = () => all("tbody tr").map(({ dataset }) => dataset.rowId);
  await expect.poll(order).toEqual(["a", "b", "c"]);
  the('th[data-column-id="name"] button').click();
  await expect.poll(order).toEqual(["c", "b", "a"]);
  expect(the("th").getAttribute("aria-sort")).toBe("ascending");
});
