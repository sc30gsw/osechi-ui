import { createSignal, flush, merge, Show } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { createDataGridState } from "#/src/create-data-grid-state.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type {
  DataGridOptions,
  DataGridPersistableState,
  DataGridSorting,
  DataGridStore,
} from "#/src/index.ts";
import { drawn } from "#/tests/support/drawn.ts";

type Boat = { id: string; name: string; crew: number };

const fleet: readonly Boat[] = Array.from({ length: 25 }, (_, index) => ({
  id: `b${index}`,
  name: `Boat ${index}`,
  crew: index % 5,
}));

const columns = [
  { id: "name", accessorKey: "name", header: "Name" },
  { id: "crew", accessorKey: "crew", header: "Crew" },
];

const key = "fleet";

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});
afterEach(() => {
  vi.useRealTimers();
});

const stored = (under = key): unknown => JSON.parse(localStorage.getItem(under) ?? "null");

type Settings = {
  readonly stateStorageKey?: string | undefined;
  readonly persistedState?: readonly DataGridPersistableState[] | undefined;
};

async function opened(
  settings: Settings,
  given: Partial<DataGridOptions<Boat>> = {},
  atOnce: Settings = {},
) {
  const [options, setOptions] = createSignal({ stateStorageKey: key, ...settings });
  const [isShown, show] = createSignal(true);
  let store!: DataGridStore<Boat>;
  const Grid = () => {
    const own = {
      data: fleet,
      columns,
      getRowId: ({ id }: Boat) => id,
      pageSize: 5,
      withRowSelection: true,
      withColumnResizing: true,
      tableOptions: { defaultColumn: { enableSorting: true } },
    };
    store = createDataGrid<Boat>(merge(own, given) as DataGridOptions<Boat>);
    createDataGridState<Boat>(
      merge(options, {
        get store() {
          return store;
        },
      }),
    );
    return (
      <p>
        {store.table
          .getRowModel()
          .rows.map(({ id }) => id)
          .join(" ")}
      </p>
    );
  };
  drawn(
    () => (
      <Show when={isShown()}>
        <Grid />
      </Show>
    ),
    400,
  );
  const settled = async () => {
    for (let turn = 0; turn < 4; turn += 1) await Promise.resolve();
    flush();
  };
  setOptions((before) => ({ ...before, ...atOnce }));
  flush();
  await settled();
  return {
    change: (act: () => void) => {
      act();
      flush();
    },
    give: (next: Settings) => {
      setOptions((before) => ({ ...before, ...next }));
      flush();
      return settled();
    },
    leave: () => {
      show(false);
      flush();
      return settled();
    },
    comeBack: () => {
      show(false);
      flush();
      show(true);
      flush();
      return settled();
    },
    store: () => store,
  };
}

const sorted = [{ id: "crew", desc: true }];

test("a change is stored after 300 milliseconds of quiet, and not before", async () => {
  const { change, store } = await opened({ persistedState: ["sorting"] });
  vi.advanceTimersByTime(1000);
  expect(stored()).toBeNull();
  change(() => store().table.setSorting(sorted));
  vi.advanceTimersByTime(299);
  expect(stored()).toBeNull();
  vi.advanceTimersByTime(1);
  expect(stored()).toEqual({ sorting: sorted });
});

test("every part comes back when the page opens again, with the page it was on", async () => {
  const all = [
    "sorting",
    "columnFilters",
    "globalFilter",
    "pagination",
    "columnSizing",
    "columnPinning",
    "rowPinning",
    "expanded",
    "rowSelection",
  ] as const;
  const state = {
    sorting: sorted,
    columnFilters: [{ id: "name", value: "1" }],
    globalFilter: "Boat",
    pagination: { pageIndex: 1, pageSize: 4 },
    columnSizing: { name: 260 },
    columnPinning: { start: ["__select__", "__expand__", "crew"], end: [] },
    rowPinning: { top: ["b12"], bottom: [] },
    expanded: { b11: true },
    rowSelection: { b11: true },
  };
  localStorage.setItem(key, JSON.stringify(state));
  const { store } = await opened(
    { persistedState: all },
    {
      withColumnPinning: true,
      withGlobalFilter: true,
      withRowExpansion: true,
      withRowPinning: true,
    },
  );
  for (const name of all) expect(store()[name], name).toEqual(state[name]);
  vi.advanceTimersByTime(300);
  expect(stored()).toEqual(state);
});

test("only the parts that are asked for are kept, and the others in the store stay as they were", async () => {
  localStorage.setItem(key, JSON.stringify({ columnSizing: { name: 300 }, rowSelection: {} }));
  const { change, store } = await opened({ persistedState: ["sorting"] });
  expect(store().columnSizing).toEqual({});
  change(() => store().table.setSorting(sorted));
  change(() => store().table.setRowSelection({ b1: true }));
  vi.advanceTimersByTime(300);
  expect(stored()).toEqual({ columnSizing: { name: 300 }, rowSelection: {}, sorting: sorted });
});

test.for([
  ["no JSON", "{"],
  ["a list", "[]"],
  ["null", "null"],
  [
    "another shape",
    '{"sorting":"crew","pagination":{"pageIndex":-1,"pageSize":0},"columnPinning":{"start":"crew"},"rowPinning":{"top":[1],"bottom":[]},"expanded":{"b1":"yes"}}',
  ],
  ["a broken item", '{"sorting":[{"id":"crew"}],"pagination":{"pageIndex":1}}'],
] as const)("what is stored as %s is passed over", async ([, text]) => {
  localStorage.setItem(key, text);
  const { store } = await opened({
    persistedState: ["sorting", "pagination", "columnPinning", "rowPinning", "expanded"],
  });
  expect(store().sorting).toEqual([]);
  expect(store().columnPinning).toEqual({ start: [], end: [] });
  expect(store().rowPinning).toEqual({ top: [], bottom: [] });
  expect(store().expanded).toEqual({});
  expect(store().pagination).toEqual({ pageIndex: 0, pageSize: 5 });
  expect(store().table.getRowModel().rows).toHaveLength(5);
});

test("a stored column that is gone leaves the rows as they are", async () => {
  localStorage.setItem(key, JSON.stringify({ sorting: [{ id: "gone", desc: true }] }));
  const { store } = await opened({ persistedState: ["sorting"] });
  expect(store().table.getRowModel().rows[0]?.id).toBe("b0");
});

test("a waiting change is stored when the grid leaves the page, and when the page is left", async () => {
  const first = await opened({ persistedState: ["sorting"] });
  first.change(() => first.store().table.setSorting(sorted));
  await first.leave();
  expect(stored()).toEqual({ sorting: sorted });
  const second = await opened({ persistedState: ["sorting"] });
  second.change(() => second.store().table.setSorting([]));
  window.dispatchEvent(new PageTransitionEvent("pagehide"));
  expect(stored()).toEqual({ sorting: [] });
});

test("a grid that is taken away and put back at once has the last change", async () => {
  const { change, comeBack, store } = await opened({ persistedState: ["sorting"] });
  change(() => store().table.setSorting(sorted));
  await comeBack();
  expect(store().sorting).toEqual(sorted);
});

test.for([
  [false, 2],
  [undefined, 0],
] as const)(
  "rows that come later, with autoResetPageIndex=%s, show page %s of a kept page 2",
  async ([autoResetPageIndex, page]) => {
    localStorage.setItem(key, JSON.stringify({ pagination: { pageIndex: 2, pageSize: 5 } }));
    const [boats, setBoats] = createSignal<readonly Boat[]>([]);
    const { change, store } = await opened(
      { persistedState: ["pagination"] },
      { autoResetPageIndex, data: boats },
    );
    change(() => setBoats(fleet));
    expect(store().pagination.pageIndex).toBe(page);
  },
);

test("another key stores what waits under the old one, and brings back its own state", async () => {
  const other = [{ id: "name", desc: false }];
  localStorage.setItem("other", JSON.stringify({ sorting: other }));
  const { change, give, store } = await opened({ persistedState: ["sorting"] });
  change(() => store().table.setSorting(sorted));
  await give({ stateStorageKey: "other" });
  expect(stored()).toEqual({ sorting: sorted });
  expect(store().sorting).toEqual(other);
  vi.advanceTimersByTime(300);
  expect(stored()).toEqual({ sorting: sorted });
  expect(stored("other")).toEqual({ sorting: other });
});

test.for([[["pagination", "sorting"]], [["sorting", "pagination"]]] as const)(
  "the page comes back with %s",
  async ([persistedState]) => {
    const pagination = { pageIndex: 2, pageSize: 5 };
    localStorage.setItem(key, JSON.stringify({ sorting: sorted, pagination }));
    const { store } = await opened({ persistedState });
    vi.advanceTimersByTime(300);
    expect(store().sorting).toEqual(sorted);
    expect(store().pagination).toEqual(pagination);
    expect(stored()).toEqual({ sorting: sorted, pagination });
  },
);

test("a list that grows before the first parts are back brings all of them back", async () => {
  const widths = { name: 210 };
  localStorage.setItem(key, JSON.stringify({ sorting: sorted, columnSizing: widths }));
  const { store } = await opened(
    { persistedState: ["sorting"] },
    {},
    { persistedState: ["sorting", "columnSizing"] },
  );
  expect(store().sorting).toEqual(sorted);
  expect(store().table.atoms.columnSizing.get()).toEqual(widths);
});

test("a part that is added is not stored before it is back", async () => {
  const widths = { name: 210 };
  localStorage.setItem(key, JSON.stringify({ sorting: sorted, columnSizing: widths }));
  const { give, leave, store } = await opened({ persistedState: ["sorting"] });
  void give({ persistedState: ["sorting", "columnSizing"] });
  await give({ persistedState: ["sorting", "columnSizing", "rowSelection"] });
  expect(store().table.atoms.columnSizing.get()).toEqual(widths);
  void give({ persistedState: ["sorting"] });
  void give({ persistedState: ["sorting", "columnSizing"] });
  await leave();
  expect(stored()).toMatchObject({ sorting: sorted, columnSizing: widths });
});

test("a part that is added and leaves at once stays as it was stored", async () => {
  const widths = { name: 210 };
  localStorage.setItem(key, JSON.stringify({ columnSizing: widths }));
  const { give, leave } = await opened({ persistedState: ["sorting"] });
  void give({ persistedState: ["sorting", "columnSizing"] });
  await leave();
  expect(stored()).toMatchObject({ columnSizing: widths });
});

test("a row stored as not selected leaves the selected ones", async () => {
  localStorage.setItem(key, JSON.stringify({ rowSelection: { b1: true, b2: false } }));
  const { store } = await opened({ persistedState: ["rowSelection"] });
  expect(store().table.atoms.rowSelection.get()).toEqual({ b1: true });
});

test("a part that is added comes back alone, and the others stay", async () => {
  localStorage.setItem(key, JSON.stringify({ sorting: [], columnSizing: { name: 300 } }));
  const { change, give, store } = await opened({ persistedState: ["sorting"] });
  change(() => store().table.setSorting(sorted));
  await give({ persistedState: ["sorting", "columnSizing"] });
  expect(store().sorting).toEqual(sorted);
  expect(store().columnSizing).toEqual({ name: 300 });
});

test.for([
  ["no key", { stateStorageKey: undefined, persistedState: ["sorting"] }],
  ["no part", { persistedState: [] }],
  ["no list", {}],
] as const)("nothing is read or stored with %s", async ([, settings]) => {
  localStorage.setItem(key, JSON.stringify({ sorting: sorted }));
  const { change, store } = await opened(settings);
  expect(store().sorting).toEqual([]);
  change(() => store().table.setSorting([{ id: "name", desc: true }]));
  vi.advanceTimersByTime(300);
  expect(stored()).toEqual({ sorting: sorted });
});

test("state that the app holds comes back through its callback", async () => {
  localStorage.setItem(key, JSON.stringify({ sorting: sorted }));
  const [sorting, setSorting] = createSignal<DataGridSorting>([]);
  const { store } = await opened(
    { persistedState: ["sorting"] },
    {
      get sorting() {
        return sorting();
      },
      onSortingChange: setSorting,
    },
  );
  flush();
  expect(sorting()).toEqual(sorted);
  expect(store().table.getRowModel().rows[0]?.original.crew).toBe(4);
});

test("an `expanded` of `true`, for every row, comes back", async () => {
  localStorage.setItem(key, JSON.stringify({ expanded: true }));
  const { store } = await opened({ persistedState: ["expanded"] }, { withRowExpansion: true });
  expect(store().expanded).toBe(true);
});

test("pins stored beside other columns of the grid's own come back behind the ones it has now", async () => {
  const columnPinning = { start: ["__expand__", "crew"], end: [] };
  localStorage.setItem(key, JSON.stringify({ columnPinning }));
  const { store } = await opened(
    { persistedState: ["columnPinning"] },
    { withColumnPinning: true },
  );
  expect(store().columnPinning.start).toEqual(["__select__", "crew"]);
});
