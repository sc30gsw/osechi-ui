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
