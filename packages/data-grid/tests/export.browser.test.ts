import { flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { copyToClipboard } from "#/src/copy-to-clipboard.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { exportToCsv } from "#/src/export-to-csv.ts";
import { exportToExcel } from "#/src/export-to-excel.ts";
import { exportToPrint } from "#/src/export-to-print.ts";
import { formatCsv } from "#/src/format-csv.ts";
import type { DataGridOptions, ExportRowScope } from "#/src/types.ts";
import { mount } from "#/tests/support/harness.ts";

type Person = { name: string; age: number | null; note?: string };

const column = createDataGridColumnHelper<Person>();
const columns = column.columns([
  column.accessor("name", { header: "Name", enableSorting: true }),
  column.accessor("age", { header: () => "Age", enableSorting: true, meta: { label: "Years" } }),
  column.accessor("note", { header: () => "Note" }),
]);
const people: readonly Person[] = [
  { name: "Cy", age: 30, note: 'says "hi", twice' },
  { name: "Ada", age: null },
  { name: "Bo", age: 25, note: "<two>\nlines & a \u0000" },
];

function tableOf(options: Partial<DataGridOptions<Person>> = {}) {
  const { table } = mount(() => createDataGrid<Person>({ data: people, columns, ...options }));
  return table;
}

function savedFiles() {
  const saved: {
    name: string;
    content: Promise<string>;
    start: Promise<number[]>;
    type: string;
  }[] = [];
  let blob = new Blob();
  const made = vi.spyOn(URL, "createObjectURL").mockImplementation((given) => {
    blob = given as Blob;
    return "blob:kept";
  });
  const clicked = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({
      name: this.download,
      content: blob.text(),
      start: blob
        .slice(0, 3)
        .arrayBuffer()
        .then((bytes) => [...new Uint8Array(bytes)]),
      type: blob.type,
    });
  });
  onTestFinished(() => {
    made.mockRestore();
    clicked.mockRestore();
  });
  return saved;
}

test("the text holds the names of the columns and every row, quoted where a value needs it", () => {
  expect(formatCsv(tableOf())).toBe(
    'Name,Years,note\nCy,30,"says ""hi"", twice"\nAda,,\nBo,25,"<two>\nlines & a \u0000"',
  );
});

test("another delimiter is the one that needs quotes", () => {
  const table = tableOf({ data: [{ name: "a;b,c", age: 1 }] });
  expect(
    formatCsv(table, { columns: ["name", "age"], delimiter: ";", includeHeaders: false }),
  ).toBe('"a;b,c";1');
});

test("the rows keep the sorting, on every page together or on the page on show", () => {
  const table = tableOf({
    pageSize: 2,
    tableOptions: { initialState: { sorting: [{ id: "name", desc: false }] } },
  });
  const names = (rows?: "all" | "page") =>
    formatCsv(table, { rows, columns: ["name"], includeHeaders: false });
  expect(names()).toBe("Ada\nBo\nCy");
  expect(names("page")).toBe("Ada\nBo");
});

test("only the selected rows go out, from every page", () => {
  const table = tableOf({ pageSize: 1, withRowSelection: true });
  table.setRowSelection({ 0: true, 2: true });
  flush();
  expect(formatCsv(table, { rows: "selected", columns: ["name"] })).toBe("Name\nCy\nBo");
});

test("a filter leaves rows out only with `filtered` and on the page on show", () => {
  const table = tableOf({
    columns: columns.map((given) => ({ ...given, enableColumnFilter: true })),
    columnFilters: [{ id: "name", value: "o" }],
    sorting: [{ id: "name", desc: true }],
    rowSelection: { "0": true },
  });
  const names = (rows: ExportRowScope) => formatCsv(table, { rows, columns: ["name"] });
  expect(names("all")).toBe("Name\nCy\nBo\nAda");
  expect(names("filtered")).toBe("Name\nBo");
  expect(names("page")).toBe("Name\nBo");
  expect(names("selected")).toBe("Name\nCy");
});

test("rows that the app sorts go out in the order of the data", () => {
  const table = tableOf({ manualSorting: true, sorting: [{ id: "name", desc: false }] });
  expect(formatCsv(table, { columns: ["name"] })).toBe("Name\nCy\nAda\nBo");
});

test("a hidden column goes out only with `all`, and ids give their own order", () => {
  const table = tableOf({
    withRowNumbers: true,
    withRowSelection: true,
    tableOptions: { initialState: { columnVisibility: { age: false } } },
  });
  const headers = (given?: "visible" | "all" | string[]) =>
    formatCsv(table, { columns: given }).split("\n")[0];
  expect(headers()).toBe("Name,note");
  expect(headers("all")).toBe("Name,Years,note");
  expect(headers(["note", "missing", "age"])).toBe("note,Years");
});

test("the columns go out in the order the grid shows them", () => {
  const table = tableOf({
    tableOptions: { initialState: { columnPinning: { start: ["note"], end: ["name"] } } },
  });
  expect(formatCsv(table).split("\n")[0]).toBe("note,Years,Name");
  expect(formatCsv(table, { columns: "all" }).split("\n")[0]).toBe("note,Years,Name");
});

test("a column with `disableExport` never goes out", () => {
  const table = tableOf({
    columns: column.columns([
      column.accessor("name", { header: "Name" }),
      column.accessor("age", { header: "Age", meta: { disableExport: true } }),
    ]),
  });
  expect(formatCsv(table, { columns: ["age", "name"] }).split("\n")[0]).toBe("Name");
});

test("`valueFormatter` writes each value, with the id of its column", () => {
  const written = formatCsv(tableOf(), {
    columns: ["name", "age"],
    includeHeaders: false,
    valueFormatter: (value, id) => `${id}:${value === null ? "none" : "some"}`,
  });
  expect(written).toBe("name:some,age:some\nname:some,age:none\nname:some,age:some");
});

test("a CSV file is saved under its name", async () => {
  const saved = savedFiles();
  exportToCsv(tableOf(), { columns: ["name"] });
  exportToCsv(tableOf(), { columns: ["name"], fileName: "people" });
  expect(saved.map(({ name }) => name)).toEqual(["data-grid-export.csv", "people.csv"]);
  expect(await saved[0]?.content).toBe("Name\nCy\nAda\nBo");
  expect(saved[0]?.type).toBe("text/csv;charset=utf-8");
});

test("a CSV file with other characters than ASCII says that it is UTF-8", async () => {
  const saved = savedFiles();
  exportToCsv(tableOf({ data: [{ name: "山田", age: 1 }] }), { columns: ["name"] });
  const text = (await saved[0]?.content) ?? "";
  expect(text.endsWith("Name\n山田")).toBe(true);
  expect(await saved[0]?.start).toEqual([0xef, 0xbb, 0xbf]);
});

test("an Excel file is valid XML, keeps numbers and has a name that Excel takes", async () => {
  const saved = savedFiles();
  exportToExcel(tableOf(), {
    fileName: "people",
    sheetName: "A/B [2026] & a very long name of a sheet",
  });
  expect(saved.map(({ name }) => name)).toEqual(["people.xls"]);
  const file = new DOMParser().parseFromString((await saved[0]?.content) ?? "", "text/xml");
  expect(file.querySelector("parsererror")).toBe(null);
  const cells = [...file.getElementsByTagName("Row")].map((row) =>
    [...row.children].map((cell) => [
      cell.firstElementChild?.getAttribute("ss:Type") ?? "empty",
      cell.textContent,
    ]),
  );
  expect(cells).toEqual([
    [
      ["String", "Name"],
      ["String", "Years"],
      ["String", "note"],
    ],
    [
      ["String", "Cy"],
      ["Number", "30"],
      ["String", 'says "hi", twice'],
    ],
    [
      ["String", "Ada"],
      ["empty", ""],
      ["empty", ""],
    ],
    [
      ["String", "Bo"],
      ["Number", "25"],
      ["String", "<two>\nlines & a "],
    ],
  ]);
  expect(file.getElementsByTagName("Worksheet")[0]?.getAttribute("ss:Name")).toBe(
    "AB 2026 & a very long name of a",
  );
});

test("a sheet name that is too long loses a whole emoji, not half of it", async () => {
  const saved = savedFiles();
  exportToExcel(tableOf(), { sheetName: `${"a".repeat(30)}\u{1F600}` });
  expect((await saved[0]?.content) ?? "").toContain(`ss:Name="${"a".repeat(30)}"`);
});

test.each(["[]", "\u0001", "''"])("a sheet named %j gets the usual name", async (sheetName) => {
  const saved = savedFiles();
  exportToExcel(tableOf(), { sheetName, includeHeaders: false, columns: ["name"] });
  const content = (await saved[0]?.content) ?? "";
  expect(content).toContain('ss:Name="Sheet1"');
  expect(content).not.toContain("Name</Data>");
});

test("a copy has tabs and no names, and is the page on show while nothing is selected", async () => {
  const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  onTestFinished(() => write.mockRestore());
  const table = tableOf({ pageSize: 2, withRowSelection: true });
  await copyToClipboard(table, { columns: ["name", "age"] });
  await copyToClipboard(table, { rows: "selected", columns: ["name"] });
  table.setRowSelection({ 2: true });
  flush();
  await copyToClipboard(table, { rows: "selected", columns: ["name"], includeHeaders: true });
  expect(write.mock.calls.map(([text]) => text)).toEqual([
    "Cy\t30\nAda\t\nBo\t25",
    "Cy\nAda",
    "Name\nBo",
  ]);
});

test("a copy is refused as a promise where the page has no clipboard", async () => {
  const absent = vi.spyOn(navigator, "clipboard", "get").mockReturnValue(undefined as never);
  onTestFinished(() => absent.mockRestore());
  await expect(copyToClipboard(tableOf())).rejects.toThrow();
});

function printWindow() {
  const frame = document.createElement("iframe");
  document.body.append(frame);
  const printed = frame.contentWindow as Window & typeof globalThis;
  const print = vi.spyOn(printed, "print").mockImplementation(() => {});
  const close = vi.spyOn(printed, "close").mockImplementation(() => {});
  const open = vi.spyOn(window, "open").mockReturnValue(printed);
  onTestFinished(() => {
    open.mockRestore();
    frame.remove();
  });
  return { close, open, page: printed.document, print, printed };
}

test("a print shows the rows in a window of its own, which closes when the print is over", () => {
  const { close, page, print, printed } = printWindow();
  exportToPrint(tableOf(), { title: "People", columns: ["name", "age"] });
  const texts = (selector: string) =>
    [...page.querySelectorAll(selector)].map((cell) => cell.textContent);
  expect(page.title).toBe("People");
  expect(texts("thead th[scope=col]")).toEqual(["Name", "Years"]);
  expect(texts("tbody td")).toEqual(["Cy", "30", "Ada", "", "Bo", "25"]);
  const cell = page.querySelector("td") as HTMLElement;
  expect(printed.getComputedStyle(cell).borderTopWidth).toBe("1px");
  expect(print).toHaveBeenCalledTimes(1);
  expect(close).not.toHaveBeenCalled();
  printed.dispatchEvent(new Event("afterprint"));
  expect(close).toHaveBeenCalledTimes(1);
});

test("a print does nothing when the browser blocks its window", () => {
  const { open, print } = printWindow();
  open.mockReturnValue(null);
  exportToPrint(tableOf());
  expect(print).not.toHaveBeenCalled();
});
