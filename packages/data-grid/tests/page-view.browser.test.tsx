import { flush, merge } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type { DataGridOptions, DataGridProps } from "#/src/index.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";
import { mount } from "#/tests/support/harness.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

await builtStylesheetLoaded();

type Person = { id: string; name: string };

function drawnGrid(
  ids: string,
  options: Partial<DataGridOptions<Person>>,
  props: Partial<DataGridProps<Person>> = {},
) {
  const store = mount(() => {
    const defaults = {
      data: Array.from(ids, (id) => ({ id, name: id.toUpperCase() })),
      columns: [{ accessorKey: "name" as const, header: "Name" }],
      getRowId: ({ id }: Person) => id,
    };
    return createDataGrid<Person>(merge(defaults, options));
  });
  const { all, the } = drawn(() => (
    <DataGrid<Person> store={store} withScrollArea={false} {...props} />
  ));
  return {
    store,
    page: (index: number) => {
      store.table.setPageIndex(index);
      flush();
    },
    box: (id: string) => the(`tr[data-row-id="${id}"] input`) as HTMLInputElement,
    all: () => the("thead input") as HTMLInputElement,
    numbers: () =>
      all("tbody tr td:nth-child(2)")
        .map(({ textContent }) => textContent)
        .join(""),
  };
}

test("the box of the header selects the rows of the page and leaves the others", async () => {
  const { store, page, box, all, numbers } = drawnGrid("abcdefg", {
    pageSize: 3,
    withRowNumbers: true,
    withRowSelection: true,
  });
  await userEvent.click(box("a"));
  page(1);
  expect([all().checked, all().indeterminate, numbers()]).toEqual([false, false, "456"]);
  await userEvent.click(all());
  expect(store.rowSelection).toEqual({ a: true, d: true, e: true, f: true });
  expect(all().checked).toBe(true);
  await userEvent.click(all());
  expect(store.rowSelection).toEqual({ a: true });
});

test("a range with Shift goes over pages", async () => {
  const { store, page, box } = drawnGrid("abcdefg", {
    pageSize: 3,
    withRowSelection: true,
  });
  await userEvent.click(box("b"));
  page(1);
  await userEvent.click(box("d"), { modifiers: ["Shift"] });
  expect(Object.keys(store.rowSelection)).toEqual(["b", "c", "d"]);
});

test("emptyState hears the number of rows that the server has", () => {
  const heard = vi.fn(() => "Nothing here");
  drawnGrid("", { manualPagination: true, rowCount: 40 }, { emptyState: heard });
  expect(heard).toHaveBeenCalledWith(expect.objectContaining({ rowCount: 40 }));
});
