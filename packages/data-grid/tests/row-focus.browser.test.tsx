import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import { focusSettled, mount } from "#/tests/support/harness.ts";
import type { DataGridProps } from "#/src/index.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

type Person = { id: string; name: string };

const column = createDataGridColumnHelper<Person>();
const columns = column.columns([
  column.accessor("name", { cell: (cell) => <button>{cell.getValue()}</button> }),
]);
const people = ["a", "b", "c", "d"].map((id) => ({ id, name: `Person ${id}` }));

let leave: (() => void) | undefined;
afterEach(() => leave?.());

function drawn(props: Partial<DataGridProps<Person>> = {}) {
  const [data, setData] = createSignal<readonly Person[]>(people);
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => {
    const store = createDataGrid<Person>({ data, columns, getRowId: ({ id }) => id });
    return (
      <>
        <button data-before="">Before</button>
        <DataGrid<Person> store={store} withScrollArea={false} {...props} />
      </>
    );
  }, host);
  flush();
  leave = () => {
    dispose();
    host.remove();
    leave = undefined;
  };
  const row = (id: string) => {
    const found = host.querySelector<HTMLElement>(`tr[data-row-id="${id}"]`);
    if (found === null) throw new Error(`It has no row ${id}.`);
    return found;
  };
  const show = (...ids: string[]) => {
    setData(ids.flatMap((id) => people.filter((person) => person.id === id)));
    flush();
  };
  const tabStops = () =>
    [...host.querySelectorAll<HTMLElement>("tbody tr")].flatMap((each) =>
      each.tabIndex === 0 ? [each.dataset.rowId] : [],
    );
  return { host, row, show, tabStops };
}

const focused = () => (document.activeElement as HTMLElement | null)?.dataset.rowId;

const pressed = async (keys: string) => {
  await userEvent.keyboard(keys);
  flush();
};

test("the arrow keys, Home and End move focus over the rows, and stop at the ends", async () => {
  const { row } = drawn();
  row("a").focus();
  const reached: (string | undefined)[] = [];
  for (const key of ["ArrowUp", "ArrowDown", "End", "ArrowDown", "ArrowUp", "Home"]) {
    await pressed(`{${key}}`);
    reached.push(focused());
  }
  expect(reached).toEqual(["a", "b", "d", "d", "c", "a"]);
});

test("Escape leaves the row, and Tab then goes back to it", async () => {
  const { row, tabStops } = drawn();
  row("a").focus();
  await pressed("{ArrowDown}{ArrowDown}");
  await pressed("{Escape}");
  expect(focused()).toBeUndefined();
  expect(tabStops()).toEqual(["c"]);
});

test("one row is the tab stop, also when the row with focus goes and when it comes back", async () => {
  const { row, show, tabStops } = drawn();
  expect(tabStops()).toEqual(["a"]);
  row("c").focus();
  await focusSettled();
  expect(tabStops()).toEqual(["c"]);
  show("b", "d");
  await focusSettled();
  expect(tabStops()).toEqual(["b"]);
  show();
  expect(tabStops()).toEqual([]);
  show("d", "c", "b", "a");
  await focusSettled();
  expect(tabStops()).toEqual(["c"]);
});

test("the first row is the tab stop after a reorder, until a row had focus", async () => {
  const { row, show, tabStops } = drawn();
  await focusSettled();
  show("d", "c", "b", "a");
  await focusSettled();
  expect(tabStops()).toEqual(["d"]);
  row("c").focus();
  await focusSettled();
  show("a", "b", "c", "d");
  await focusSettled();
  expect(tabStops()).toEqual(["c"]);
});

test("a key pressed in a control of a cell is the control's own", async () => {
  const onRowClick = vi.fn();
  const { row } = drawn({ onRowClick });
  const button = row("b").querySelector("button");
  button?.focus();
  await pressed("{ArrowDown}{Escape}");
  expect(document.activeElement).toBe(button);
  button?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  expect(onRowClick).not.toHaveBeenCalled();
});

test("a shortcut of the browser on a row stays the browser's", () => {
  const { row } = drawn();
  row("b").focus();
  const shortcuts = ["altKey", "ctrlKey", "metaKey", "shiftKey"].flatMap((held) => [
    { held, key: "Home" },
    { held, key: "Escape" },
  ]);
  const taken = shortcuts.map(({ held, key }) => {
    const event = new KeyboardEvent("keydown", {
      key,
      [held]: true,
      bubbles: true,
      cancelable: true,
    });
    row("b").dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(taken).not.toContain(true);
  expect(focused()).toBe("b");
});

test("Enter calls onRowClick with the row, after the onKeyDown that getRowProps gives", async () => {
  const calls: string[] = [];
  const { row } = drawn({
    getRowProps: ({ id }) => ({ onKeyDown: ({ key }) => calls.push(`own ${id} ${key}`) }),
    onRowClick: ({ id }, { type }) => calls.push(`grid ${id} ${type}`),
  });
  row("b").focus();
  await pressed("{Enter}");
  await pressed("{ArrowDown}");
  expect(calls).toEqual(["own b Enter", "grid b keydown", "own b ArrowDown"]);
  expect(focused()).toBe("c");
});

test("a key that onKeyDown of getRowProps prevents does nothing in the grid", async () => {
  const onRowClick = vi.fn();
  const { row } = drawn({
    getRowProps: () => ({ onKeyDown: (event) => event.preventDefault() }),
    onRowClick,
  });
  row("b").focus();
  await pressed("{ArrowDown}{Enter}{Escape}");
  expect(focused()).toBe("b");
  expect(onRowClick).not.toHaveBeenCalled();
});

test("the keys of a grid inside a cell stay in that grid", async () => {
  const inner = mount(() =>
    createDataGrid<Person>({ data: people, columns, getRowId: ({ id }) => id }),
  );
  const { host, row } = drawn({
    store: mount(() =>
      createDataGrid<Person>({
        data: people,
        columns: column.columns([
          column.accessor("name", { cell: () => <DataGrid<Person> store={inner} /> }),
        ]),
        getRowId: ({ id }) => `outer-${id}`,
      }),
    ),
  });
  row("outer-a").focus();
  await pressed("{ArrowDown}");
  expect(focused()).toBe("outer-b");
  const nested = host.querySelectorAll<HTMLElement>('tr[data-row-id="d"]')[1];
  nested?.focus();
  await pressed("{ArrowDown}");
  expect(document.activeElement).toBe(nested);
});

test("the arrow keys scroll a grid with the browser's own scrollbars sideways from a row", async () => {
  const { host, row } = drawn();
  host.style.width = "80px";
  const scroller = host.querySelector<HTMLElement>("[data-native]");
  if (scroller === null) throw new Error("It has no scroller of its own.");
  scroller.style.overflow = "auto";
  row("a").focus();
  expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
  await pressed("{ArrowRight}");
  await expect.poll(() => scroller.scrollLeft).toBeGreaterThan(0);
});
