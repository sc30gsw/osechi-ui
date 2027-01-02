import { createDataGrid, DataGrid, type DataGridOptions } from "@osechi/data-grid";
import { createSignal, flush, merge } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";

type Song = { id: string; title: string };

const songs: Song[] = ["Alba", "Brisa", "Cielo", "Duna"].map((title) => ({
  id: title.toLowerCase(),
  title,
}));

await builtStylesheetLoaded();

function renderSongs(given: Partial<DataGridOptions<Song>> = {}) {
  const [data, setData] = createSignal<readonly Song[]>(songs);
  const onRowOrderChange = vi.fn((records: Song[]) => {
    setData(records);
  });
  const view = drawn(() => {
    const store = createDataGrid<Song>(
      merge(
        {
          data,
          columns: [{ accessorKey: "title", header: "Title", enableSorting: true }],
          getRowId: (song: Song) => song.id,
          onRowOrderChange,
        },
        given,
      ),
    );
    return <DataGrid store={store} />;
  }, 400);
  const rows = () => view.all<HTMLElement>("tbody tr");
  const titles = () => rows().map((row) => row.textContent);
  const handleOf = (title: string) => {
    const row = rows().find((each) => each.textContent === title);
    return row?.querySelector<HTMLElement>("button") ?? expect.fail(`no handle for ${title}`);
  };
  return { ...view, handleOf, onRowOrderChange, rows, setData, titles };
}

function press(element: Element, key: string, held: KeyboardEventInit = {}) {
  element.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...held }),
  );
  flush();
}

async function point(target: EventTarget, type: string, clientY: number) {
  const at = {
    clientX: 20,
    clientY,
    button: 0,
    isPrimary: true,
    pointerId: 1,
    pointerType: "mouse",
  };
  target.dispatchEvent(
    new PointerEvent(type, {
      ...at,
      bubbles: true,
      cancelable: true,
      buttons: type === "pointerup" ? 0 : 1,
    }),
  );
  await new Promise(requestAnimationFrame);
  flush();
}

const middleOf = (element: Element | undefined) => {
  const { top, height } = element?.getBoundingClientRect() ?? expect.fail("no element");
  return top + height / 2;
};

test("a drag of a handle moves the row under the pointer and tells the app once", async () => {
  const { handleOf, onRowOrderChange, rows, titles } = renderSongs();
  const handle = handleOf("Alba");
  const from = middleOf(rows()[0]);
  const to = middleOf(rows()[2]) + 4;
  await point(handle, "pointerdown", from);
  await point(handle, "pointermove", from + 10);
  await point(handle, "pointermove", to);
  expect(titles()).toEqual(["Brisa", "Cielo", "Alba", "Duna"]);
  expect(onRowOrderChange).not.toHaveBeenCalled();
  expect(rows()[2]).toHaveAttribute("data-dragging");
  expect(middleOf(rows()[2])).toBeCloseTo(to, 0);
  await point(handle, "pointerup", to);
  expect(onRowOrderChange).toHaveBeenCalledTimes(1);
  expect(onRowOrderChange.mock.calls[0]?.[0].map(({ title }) => title)).toEqual([
    "Brisa",
    "Cielo",
    "Alba",
    "Duna",
  ]);
  expect(titles()).toEqual(["Brisa", "Cielo", "Alba", "Duna"]);
  expect(rows()[2]).not.toHaveAttribute("data-dragging");
});

test("Escape puts a dragged row back", async () => {
  const { handleOf, onRowOrderChange, rows, titles } = renderSongs();
  const handle = handleOf("Alba");
  const from = middleOf(rows()[0]);
  await point(handle, "pointerdown", from);
  await point(handle, "pointermove", middleOf(rows()[3]));
  expect(titles()).toEqual(["Brisa", "Cielo", "Alba", "Duna"]);
  press(document.body, "Escape");
  expect(titles()).toEqual(["Alba", "Brisa", "Cielo", "Duna"]);
  expect(onRowOrderChange).not.toHaveBeenCalled();
});

test("Space on a handle picks the row up, the arrows move it, and Space drops it", () => {
  const { handleOf, onRowOrderChange, titles } = renderSongs();
  const handle = handleOf("Duna");
  handle.focus();
  press(handle, " ");
  press(handle, "ArrowUp");
  press(handle, "ArrowUp");
  expect(titles()).toEqual(["Alba", "Duna", "Brisa", "Cielo"]);
  expect(onRowOrderChange).not.toHaveBeenCalled();
  press(handle, " ");
  expect(onRowOrderChange).toHaveBeenCalledTimes(1);
  expect(titles()).toEqual(["Alba", "Duna", "Brisa", "Cielo"]);
  expect(document.activeElement).toBe(handleOf("Duna"));
});

test.each([
  { ids: "ids of its own", given: {} },
  { ids: "ids by index", given: { getRowId: undefined } },
])("Alt and an arrow move the row with focus, which keeps it, with $ids", ({ given }) => {
  const { rows, titles } = renderSongs(given);
  rows()[0]?.focus();
  press(rows()[0] ?? document.body, "ArrowDown", { altKey: true });
  expect(titles()).toEqual(["Brisa", "Alba", "Cielo", "Duna"]);
  expect(document.activeElement?.textContent).toBe("Alba");
  press(rows()[1] ?? document.body, "ArrowDown", { altKey: true });
  press(rows()[2] ?? document.body, "ArrowDown", { altKey: true });
  press(rows()[3] ?? document.body, "ArrowDown", { altKey: true });
  expect(titles()).toEqual(["Brisa", "Cielo", "Duna", "Alba"]);
});

test("a move on a page keeps the records of the other pages where they are", () => {
  const { onRowOrderChange, rows, titles } = renderSongs({ pageSize: 2 });
  press(rows()[0] ?? document.body, "ArrowDown", { altKey: true });
  expect(titles()).toEqual(["Brisa", "Alba"]);
  expect(onRowOrderChange.mock.calls[0]?.[0].map(({ title }) => title)).toEqual([
    "Brisa",
    "Alba",
    "Cielo",
    "Duna",
  ]);
});

test("a move among filtered rows keeps the records that the filter hides where they are", () => {
  const { onRowOrderChange, rows, titles } = renderSongs({
    withGlobalFilter: true,
    tableOptions: { initialState: { globalFilter: "a" } },
    globalFilterFn: (row) => row.id !== "brisa",
  });
  press(rows()[0] as HTMLElement, "ArrowDown", { altKey: true });
  expect(onRowOrderChange.mock.calls[0]?.[0].map(({ title }) => title)).toEqual([
    "Cielo",
    "Brisa",
    "Alba",
    "Duna",
  ]);
  expect(titles()).toEqual(["Cielo", "Alba", "Duna"]);
});

test("rows that the user orders do not sort", () => {
  const { all } = renderSongs();
  expect(all("thead button")).toEqual([]);
});

test("there is no handle without a callback, with children, or when it is turned off", () => {
  const off = [
    { onRowOrderChange: undefined },
    { onRowOrderChange: undefined, withRowReorder: true },
    { withRowReorder: false },
    { tableOptions: { getSubRows: () => undefined } },
  ];
  for (const given of off) expect(renderSongs(given).all("tbody button")).toEqual([]);
});

test("the app names the handles and the sentences of a screen reader", () => {
  const rowMoved = vi.fn(() => "");
  const { all } = drawn(() => {
    const store = createDataGrid<Song>({
      data: songs,
      columns: [{ accessorKey: "title", header: "Title" }],
      getRowId: (song) => song.id,
      onRowOrderChange: () => undefined,
    });
    return <DataGrid store={store} labels={{ dragToReorder: "Mover", rowMoved }} />;
  }, 400);
  const [handle] = all<HTMLElement>("tbody button");
  expect(handle).toHaveAttribute("aria-label", "Mover");
  press(handle ?? document.body, " ");
  expect(rowMoved).toHaveBeenCalledWith(
    expect.objectContaining({ type: "grab", label: "Alba", position: 1, total: 4 }),
  );
});

test("a dragged row stays under the pointer while the grid scrolls", async () => {
  const many = Array.from({ length: 40 }, (_, index) => ({
    id: `s${index}`,
    title: `Song ${index}`,
  }));
  const { all, the } = drawn(() => {
    const store = createDataGrid<Song>({
      data: many,
      columns: [{ accessorKey: "title", header: "Title" }],
      getRowId: (song) => song.id,
      onRowOrderChange: () => undefined,
    });
    return <DataGrid store={store} height={200} withScrollArea={false} />;
  }, 400);
  const handle = the("tbody button");
  const row = the('[data-row-id="s0"]');
  const from = middleOf(row);
  await point(handle, "pointerdown", from);
  await point(handle, "pointermove", from + 40);
  const scroller = all("div").find((each) => each.scrollHeight > each.clientHeight + 50);
  scroller?.scrollBy(0, 160);
  await expect.poll(() => scroller?.scrollTop).toBeGreaterThanOrEqual(160);
  await point(handle, "pointermove", from + 40);
  expect(middleOf(row)).toBeCloseTo(from + 40, 0);
  expect(all("tbody tr").indexOf(row)).toBeGreaterThan(4);
  await point(handle, "pointerup", from + 40);
});

test("a move on a later page stays on that page", () => {
  const { rows, titles } = renderSongs({
    pagination: undefined,
    pageSize: 2,
    tableOptions: { initialState: { pagination: { pageIndex: 1, pageSize: 2 } } },
  });
  expect(titles()).toEqual(["Cielo", "Duna"]);
  rows()[0]?.focus();
  press(rows()[0] ?? document.body, "ArrowDown", { altKey: true });
  expect(titles()).toEqual(["Duna", "Cielo"]);
  expect(document.activeElement?.textContent).toBe("Cielo");
});

test("a move right after a drop starts from the new order, with ids by index", () => {
  const { handleOf, rows, titles } = renderSongs({ getRowId: undefined });
  const handle = handleOf("Alba");
  handle.focus();
  for (const key of [" ", "ArrowDown", "ArrowDown", " "])
    press(document.activeElement ?? handle, key);
  expect(titles()).toEqual(["Brisa", "Cielo", "Alba", "Duna"]);
  expect(document.activeElement).toBe(handleOf("Alba"));
  press(rows()[1] ?? document.body, "ArrowDown", { altKey: true });
  expect(titles()).toEqual(["Brisa", "Alba", "Cielo", "Duna"]);
});

test("a move right after a refused drop starts from the order of the app", () => {
  let answer: (records: Song[]) => void = () => setData([...songs]);
  const setAnswer = (next: typeof answer) => {
    answer = next;
  };
  const { handleOf, rows, setData, titles } = renderSongs({
    onRowOrderChange: (records) => answer(records),
  });
  const handle = handleOf("Alba");
  handle.focus();
  for (const key of [" ", "ArrowDown", "ArrowDown", " "]) press(handle, key);
  expect(titles()).toEqual(["Alba", "Brisa", "Cielo", "Duna"]);
  const moved = vi.fn<(titles: string[]) => void>();
  setAnswer((records) => moved(records.map(({ title }) => title)));
  press(rows()[2] ?? document.body, "ArrowUp", { altKey: true });
  expect(moved).toHaveBeenCalledWith(["Alba", "Cielo", "Brisa", "Duna"]);
});

test("focus follows a moved row that the app stores as a new record, with ids by index", () => {
  const { rows, setData, titles } = renderSongs({
    getRowId: undefined,
    onRowOrderChange: (records) => setData(records.map((song) => ({ ...song }))),
  });
  rows()[0]?.focus();
  press(rows()[0] ?? document.body, "ArrowDown", { altKey: true });
  expect(titles()).toEqual(["Brisa", "Alba", "Cielo", "Duna"]);
  expect(document.activeElement?.textContent).toBe("Alba");
});

test("a late answer leaves the focus where the user has moved it", () => {
  const { rows, setData, titles } = renderSongs({ onRowOrderChange: () => undefined });
  const field = document.body.appendChild(document.createElement("input"));
  rows()[0]?.focus();
  press(rows()[0] ?? document.body, "ArrowDown", { altKey: true });
  field.focus();
  setData([...songs].reverse());
  flush();
  expect(titles()).toEqual(["Duna", "Cielo", "Brisa", "Alba"]);
  expect(document.activeElement).toBe(field);
  field.remove();
});

test.each([
  { how: "picked up", start: " ", held: {} },
  { how: "with Alt", start: undefined, held: { altKey: true } },
])("a row moved by the keyboard stays in view, $how", ({ start, held }) => {
  const many = Array.from({ length: 30 }, (_, index) => ({
    id: `s${index}`,
    title: `Song ${index}`,
  }));
  const [data, setData] = createSignal<readonly Song[]>(many);
  const view = drawn(() => {
    const store = createDataGrid<Song>({
      data,
      columns: [{ accessorKey: "title", header: "Title" }],
      getRowId: (song) => song.id,
      onRowOrderChange: (records) => {
        setData(records);
      },
    });
    return <DataGrid store={store} height={200} withScrollArea={false} />;
  }, 400);
  const row = view.the('[data-row-id="s0"]');
  const target = start ? view.the('[data-row-id="s0"] button') : row;
  target.focus();
  if (start) press(target, start);
  for (let step = 0; step < 12; step += 1) press(target, "ArrowDown", held);
  const scroller = row.closest("table")?.parentElement ?? expect.fail("no scroller");
  expect(scroller.scrollTop).toBeGreaterThan(0);
  expect(row.getBoundingClientRect().bottom).toBeLessThanOrEqual(
    scroller.getBoundingClientRect().bottom + 1,
  );
  if (!start) return;
  press(target, "Escape");
  expect(view.all("tbody tr")[0]).toBe(row);
  expect(row.getBoundingClientRect().top).toBeGreaterThanOrEqual(
    scroller.getBoundingClientRect().top,
  );
});

const seeThrough = /\/|rgba/;

test("a striped row is solid while it moves", () => {
  const view = drawn(() => {
    const store = createDataGrid<Song>({
      data: songs,
      columns: [{ accessorKey: "title", header: "Title" }],
      onRowOrderChange: () => undefined,
    });
    return <DataGrid store={store} striped />;
  }, 400);
  const row = view.the("tbody tr");
  const color = () => getComputedStyle(row).backgroundColor;
  expect(color()).toMatch(seeThrough);
  press(view.the("tbody button"), " ");
  expect(color()).not.toMatch(seeThrough);
});

test("a refused move does not keep the page when the records change later", () => {
  const { rows, setData, titles } = renderSongs({
    pageSize: 2,
    onRowOrderChange: () => undefined,
    tableOptions: { initialState: { pagination: { pageIndex: 1, pageSize: 2 } } },
  });
  press(rows()[0] ?? document.body, "ArrowDown", { altKey: true });
  setData(songs.slice(0, 3));
  flush();
  expect(titles()).toEqual(["Alba", "Brisa"]);
});

test("a row in the hand stays there when the same records come again after a refused move", () => {
  const { handleOf, rows, setData, titles } = renderSongs({ onRowOrderChange: () => undefined });
  press(rows()[0] ?? document.body, "ArrowDown", { altKey: true });
  const handle = handleOf("Alba");
  handle.focus();
  press(handle, " ");
  press(handle, "ArrowDown");
  setData([...songs]);
  flush();
  expect(titles()).toEqual(["Brisa", "Alba", "Cielo", "Duna"]);
  expect(rows()[1]).toHaveAttribute("data-moving");
});

test("a late answer leaves the page alone when the focus has gone", () => {
  const { rows, setData } = renderSongs({ onRowOrderChange: () => undefined });
  rows()[0]?.focus();
  press(rows()[0] ?? document.body, "ArrowDown", { altKey: true });
  rows()[0]?.blur();
  setData([...songs].reverse());
  flush();
  expect(document.activeElement).toBe(document.body);
});

test("a step of a drag with a focused handle does not scroll the grid", async () => {
  const many = Array.from({ length: 30 }, (_, index) => ({
    id: `s${index}`,
    title: `Song ${index}`,
  }));
  const { all, the } = drawn(() => {
    const store = createDataGrid<Song>({
      data: many,
      columns: [{ accessorKey: "title", header: "Title" }],
      getRowId: (song) => song.id,
      onRowOrderChange: () => undefined,
    });
    return <DataGrid store={store} height={200} withScrollArea={false} />;
  }, 400);
  const handle = the("tbody button");
  const scroller = the("table").parentElement ?? expect.fail("no scroller");
  const scrolled = vi.spyOn(Element.prototype, "scrollIntoView");
  const from = middleOf(the("tbody tr"));
  await point(handle, "pointerdown", from);
  handle.focus();
  for (const moved of [20, 50, 80]) await point(handle, "pointermove", from + moved);
  expect(all("tbody tr").indexOf(the('[data-row-id="s0"]'))).toBeGreaterThan(0);
  expect(scrolled).not.toHaveBeenCalled();
  expect(scroller.scrollTop).toBe(0);
  await point(handle, "pointerup", from + 80);
  scrolled.mockRestore();
});

test("a row that is dragged past the end stays in sight at the last place", async () => {
  const { handleOf, rows } = renderSongs();
  const handle = handleOf("Alba");
  const from = middleOf(rows()[0]);
  const last = middleOf(rows()[3]);
  await point(handle, "pointerdown", from);
  await point(handle, "pointermove", from + 20);
  await point(handle, "pointermove", last + 300);
  expect(rows()[3]?.textContent).toBe("Alba");
  expect(middleOf(rows()[3])).toBeCloseTo(last, 0);
  await point(handle, "pointermove", from - 300);
  expect(middleOf(rows()[0])).toBeCloseTo(from, 0);
  await point(handle, "pointerup", from - 300);
});

test("a pinned row has no handle and stays while the others move past it", () => {
  const { all, handleOf, onRowOrderChange, rows, titles } = renderSongs({
    rowPinning: { top: ["cielo"], bottom: [] },
  });
  const pinned = rows()[0];
  expect(titles()).toEqual(["Cielo", "Alba", "Brisa", "Duna"]);
  expect(pinned?.querySelector("button")).toBeNull();
  expect(pinned).not.toHaveAttribute("aria-keyshortcuts");
  if (pinned) press(pinned, "ArrowDown", { altKey: true });
  expect(onRowOrderChange).not.toHaveBeenCalled();
  const handle = handleOf("Alba");
  handle.focus();
  press(handle, " ");
  press(handle, "ArrowUp");
  press(handle, "ArrowDown");
  press(handle, "ArrowDown");
  press(handle, " ");
  expect(titles()).toEqual(["Cielo", "Brisa", "Duna", "Alba"]);
  expect(onRowOrderChange.mock.calls[0]?.[0].map(({ title }) => title)).toEqual([
    "Brisa",
    "Duna",
    "Cielo",
    "Alba",
  ]);
  expect(all("[data-moving]")).toEqual([]);
});
