import { textOf, valuesOf } from "#/src/internal-exported.ts";
import { save } from "#/src/internal-save.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridTable, ExportOptions } from "#/src/types.ts";

/** What `exportToExcel` writes, and how. */
export type ExportExcelOptions = ExportOptions & {
  /** The name of the file, without `.xls`. Default `data-grid-export`. */
  fileName?: string | undefined;
  /** The name of the sheet. Excel takes 31 characters and none of `[]:*?/\`, and no `'` at an end, so the rest is left out. Default `Sheet1`. */
  sheetName?: string | undefined;
  /** Whether the first row holds the names of the columns. Default `true`. */
  includeHeaders?: boolean | undefined;
};

const longestSheetName = 31;

const entities = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
} as const;

function legal(text: string): string {
  return text.replace(/[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu, "");
}

function sheetNameOf(given: string): string {
  const short = legal(given)
    .replace(/[[\]:*?/\\]/g, "")
    .slice(0, longestSheetName);
  return legal(short).replace(/^'+|'+$/g, "") || "Sheet1";
}

function escaped(text: string): string {
  return legal(text).replace(
    /[&<>"]/g,
    (character) => entities[character as keyof typeof entities],
  );
}

function cellOf(value: unknown): string {
  if (value === null || value === undefined) return "<Cell/>";
  const type = Number.isFinite(value) ? "Number" : "String";
  return `<Cell><Data ss:Type="${type}">${escaped(textOf(value))}</Data></Cell>`;
}

/**
 * Saves the rows of a grid as a file that Excel opens. A number stays a number, unless
 * `valueFormatter` makes it a text.
 *
 * ```tsx
 * <Button onClick={() => exportToExcel(grid.table, { sheetName: "People" })}>Export</Button>;
 * ```
 *
 * @param table The table of the grid, `store.table`.
 * @param options The names of the file and the sheet, and the rows and the columns to write.
 */
export function exportToExcel<Data extends RowData>(
  table: DataGridTable<Data>,
  options: ExportExcelOptions = {},
): void {
  const { headers, rows } = valuesOf(table, options);
  const lines = [...((options.includeHeaders ?? true) ? [headers] : []), ...rows].map(
    (line) => `<Row>${line.map(cellOf).join("")}</Row>`,
  );
  const file = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="${escaped(sheetNameOf(options.sheetName ?? ""))}">
<Table>
${lines.join("\n")}
</Table>
</Worksheet>
</Workbook>`;
  save(file, `${options.fileName ?? "data-grid-export"}.xls`, "application/vnd.ms-excel");
}
