import { createSignal, flush, merge } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { page as browser, userEvent } from "vite-plus/test/browser";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type { DataGridFooterProps, DataGridOptions, DataGridProps } from "#/src/index.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

await builtStylesheetLoaded();

type Item = { id: number };

const column = createDataGridColumnHelper<Item>();
const columns = column.columns([column.accessor("id", { header: "Number", size: 150 })]);
const numbered = (count: number): Item[] => Array.from({ length: count }, (_, id) => ({ id }));

const part = (name: string) => `.osechi-DataGrid-${name}`;

function footed(
  options: Partial<DataGridOptions<Item>>,
  footer: DataGridFooterProps = {},
  props: Partial<DataGridProps<Item>> = {},
) {
  const page = drawn(() => {
    const store = createDataGrid<Item>(merge({ columns, data: numbered(23) }, options));
    return (
      <DataGrid<Item> store={store} withScrollArea={false} w={640} {...props}>
        <DataGrid.Footer {...footer} />
      </DataGrid>
    );
  });
  return {
    ...page,
    has: (name: string) => page.all(part(name)).length > 0,
    numbers: () =>
      page
        .all(`${part("footerPages")} button`)
        .map(({ textContent }) => textContent)
        .filter(Boolean),
    status: () => page.the(part("footerStatus")).textContent,
  };
}

test("the footer tells the rows on show and goes to another page", async () => {
  const asked = vi.fn();
  const { all, status } = footed({ pageSize: 10 }, { paginationProps: { onChange: asked } });
  expect(status()).toBe("1–10 of 23");
  await userEvent.click(browser.getByRole("button", { name: "3", exact: true }));
  flush();
  expect(status()).toBe("21–23 of 23");
  expect(all("tbody tr")).toHaveLength(3);
  expect(asked).toHaveBeenCalledWith(3);
  await userEvent.click(browser.getByRole("button", { name: "Previous page" }));
  flush();
  expect(status()).toBe("11–20 of 23");
});

test("another page size keeps the first row of the page on show", async () => {
  const chosen = vi.fn();
  const { status } = footed({ pageSize: 10 }, { selectProps: { onChange: chosen } });
  await userEvent.click(browser.getByRole("button", { name: "3", exact: true }));
  await userEvent.click(browser.getByRole("combobox", { name: "Rows per page" }));
  await userEvent.click(browser.getByRole("option", { name: "25 / page" }));
  flush();
  expect(status()).toBe("23 rows");
  expect(chosen.mock.calls[0]?.[0]).toBe(25);
});

test("the size in use is among the page sizes, in order", async () => {
  footed({ pageSize: 7 }, { pageSizeOptions: [20, 5] });
  await userEvent.click(browser.getByRole("combobox", { name: "Rows per page" }));
  const options = browser.getByRole("option").elements();
  expect(options.map(({ textContent }) => textContent)).toEqual([
    "5 / page",
    "7 / page",
    "20 / page",
  ]);
});

test("the size the grid started with stays among the page sizes", async () => {
  footed({ data: numbered(8), pageSize: 5 });
  const size = browser.getByRole("combobox", { name: "Rows per page" });
  await userEvent.click(size);
  await userEvent.click(browser.getByRole("option", { name: "10 / page" }));
  flush();
  await expect.element(size).toHaveValue("10 / page");
  await userEvent.click(size);
  await userEvent.click(browser.getByRole("option", { name: "5 / page", exact: true }));
  await expect.element(size).toHaveValue("5 / page");
});

test("a label given to the Select of the page size names it", () => {
  footed({ pageSize: 10 }, { selectProps: { label: "People on a page" } });
  expect(browser.getByRole("combobox", { name: "People on a page" }).elements()).toHaveLength(1);
});

test("one page leaves the pages out, and the page size too when no other size would split the rows", () => {
  const few = footed({ data: numbered(4), pageSize: 10 });
  expect(few.status()).toBe("4 rows");
  expect([few.has("footerPagination"), few.has("footerPageSize")]).toEqual([false, false]);
  const many = footed({ pageSize: 50 });
  expect([many.has("footerPagination"), many.has("footerPageSize")]).toEqual([false, true]);
  const kept = footed({ data: numbered(4), pageSize: 10 }, { hideWithOnePage: false });
  expect(kept.status()).toBe("1–4 of 4");
  expect([kept.has("footerPagination"), kept.has("footerPageSize")]).toEqual([true, true]);
  const bare = footed({ pageSize: 50 }, { pagination: "none" });
  expect(bare.has("footerPageSize")).toBe(false);
});

test("a grid without pages counts its rows alone, one or none of them too", () => {
  const [data, setData] = createSignal<readonly Item[]>(numbered(23));
  const { has, status } = footed({ data });
  expect(status()).toBe("23 rows");
  expect([has("footerPagination"), has("footerPageSize")]).toEqual([false, false]);
  setData(numbered(1));
  flush();
  expect(status()).toBe("1 row");
  setData([]);
  flush();
  expect(status()).toBe("0 rows");
});

test("a server that does not count its rows gets arrows, and a next page after a full one", async () => {
  const [data, setData] = createSignal<readonly Item[]>(numbered(5));
  const { numbers, status } = footed({ data, manualPagination: true, pageSize: 5 });
  expect(numbers()).toEqual([]);
  expect(status()).toBe("Page 1");
  const next = browser.getByRole("button", { name: "Next page" });
  await userEvent.click(next);
  setData(numbered(2));
  flush();
  expect(status()).toBe("Page 2");
  await expect.element(next).toBeDisabled();
});

test("the arrows stay while a server that does not count has not answered yet", async () => {
  const { status } = footed({ data: numbered(2), manualPagination: true, pageSize: 5 });
  expect(status()).toBe("Page 1");
  const next = browser.getByRole("button", { name: "Next page" });
  await expect.element(next).toBeDisabled();
});

test("a server that counts its pages but not its rows gets the numbers", () => {
  const { numbers, status } = footed({
    data: numbered(5),
    manualPagination: true,
    pageCount: 3,
    pageSize: 5,
  });
  expect(status()).toBe("Page 1 of 3");
  expect(numbers()).toEqual(["1", "2", "3"]);
});

test("the long status tells the selected rows, and labels speak another language", () => {
  const { status, the } = footed(
    {
      pageSize: 10,
      withRowSelection: true,
      tableOptions: { initialState: { rowSelection: { "1": true, "2": true } } },
    },
    { pagination: "arrows", statusFormat: "long" },
    {
      labels: {
        footerPage: "{page}/{total}",
        footerRangeLong: "{total} 件中 {from} 〜 {to}",
        footerSelected: "{count} 件を選択",
        paginationNext: "次へ",
      },
    },
  );
  expect(status()).toBe("23 件中 1 〜 10 · 2 件を選択");
  expect(the(part("footerPagination")).textContent).toBe("1/3");
  expect(browser.getByRole("button", { name: "次へ" }).elements()).toHaveLength(1);
});

test("children take the place of all of it", () => {
  const { has, the } = footed({ pageSize: 10 }, { children: "Prices without tax" });
  expect(the(part("footer")).textContent).toBe("Prices without tax");
  expect(has("footerStatus")).toBe(false);
});

test("a narrow grid puts the pages on a line of their own and names the page in their place", () => {
  const { numbers, the } = footed({ pageSize: 10 }, {}, { w: 330 });
  const top = (name: string) => the(part(name)).getBoundingClientRect().top;
  expect(top("footerPagination")).toBeGreaterThan(top("footerPageSize"));
  expect(numbers()).toContain("1");
  const shown = browser.getByText("Page 1 of 3").element();
  expect(shown.getBoundingClientRect().width).toBeGreaterThan(0);
  const footer = the(part("footer"));
  expect(footer.scrollWidth).toBe(footer.clientWidth);
});

test("a server that counts its rows but not its pages still gives the pages", () => {
  const { numbers, status } = footed({
    data: numbered(10),
    manualPagination: true,
    pageSize: 10,
    rowCount: 23,
    pageCount: -1,
  });
  expect(status()).toBe("1–10 of 23");
  expect(numbers()).toEqual(["1", "2", "3"]);
});

test("a page without an end holds all rows", () => {
  const { status } = footed(
    { pagination: { pageIndex: 0, pageSize: Number.POSITIVE_INFINITY } },
    { hideWithOnePage: false },
  );
  expect(status()).toBe("1–23 of 23");
});

test("a grid with no rows is on page 1 of 1", () => {
  const { the } = footed(
    { data: [], pageSize: 10 },
    { hideWithOnePage: false, pagination: "arrows" },
  );
  expect(the(part("footerPagination")).textContent).toBe("Page 1 of 1");
});
