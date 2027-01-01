import { type Exported, textOf, valuesOf } from "#/src/internal-exported.ts";
import type { BrowserCallback } from "#/src/internal-save.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridTable, ExportOptions } from "#/src/types.ts";

/** What `exportToPrint` prints. */
export type ExportPrintOptions = ExportOptions & {
  /** The title of the printed page. Default: the title of the page. */
  title?: string | undefined;
};

const cellLook = "border:1px solid #ddd;font-size:13px;padding:8px;text-align:start;";

const print: BrowserCallback<[exported: Exported, title: string | undefined], void> = (
  exported,
  title,
) => {
  const printed = window.open("", "_blank");
  if (!printed) return;
  const page = printed.document;
  const drawn = page.createElement("table");
  drawn.style.cssText = "border-collapse:collapse;width:100%";
  const headerRow = drawn.createTHead().insertRow();
  for (const header of exported.headers) {
    const cell = page.createElement("th");
    cell.scope = "col";
    cell.style.cssText = `${cellLook}background:#f5f5f5;font-weight:600`;
    cell.textContent = header;
    headerRow.append(cell);
  }
  const body = drawn.createTBody();
  for (const [index, row] of exported.rows.entries()) {
    const line = body.insertRow();
    if (index % 2 === 1) line.style.backgroundColor = "#fafafa";
    for (const value of row) {
      const cell = line.insertCell();
      cell.style.cssText = cellLook;
      cell.textContent = textOf(value);
    }
  }
  page.title = title ?? document.title;
  page.documentElement.lang = document.documentElement.lang;
  page.documentElement.dir = document.documentElement.dir;
  page.body.style.margin = "0";
  page.body.style.fontFamily = "system-ui, sans-serif";
  page.body.append(drawn);
  printed.addEventListener("afterprint", () => printed.close(), { once: true });
  printed.focus();
  printed.print();
};

/**
 * Prints the rows of a grid from a window of its own, which closes after the print. It does nothing
 * when the browser blocks the window, so call it in the handler of a press.
 *
 * ```tsx
 * <Button onClick={() => exportToPrint(grid.table, { title: "People" })}>Print</Button>;
 * ```
 *
 * @param table The table of the grid, `store.table`.
 * @param options The title, and the rows and the columns to print.
 */
export function exportToPrint<Data extends RowData>(
  table: DataGridTable<Data>,
  options: ExportPrintOptions = {},
): void {
  print(valuesOf(table, options), options.title);
}
