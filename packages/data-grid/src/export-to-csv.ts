import { type ExportCsvOptions, formatCsv } from "#/src/format-csv.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import { save } from "#/src/internal-save.ts";
import type { DataGridTable } from "#/src/types.ts";

/**
 * Saves the rows of a grid as a CSV file. A file with other characters than ASCII starts with a byte
 * order mark, without which Excel reads them wrong. `formatCsv` says what to do about formulas.
 *
 * ```tsx
 * <Button onClick={() => exportToCsv(grid.table, { fileName: "people" })}>Export</Button>;
 * ```
 *
 * @param table The table of the grid, `store.table`.
 * @param options The name of the file, the rows and the columns to write, and how.
 */
export function exportToCsv<Data extends RowData>(
  table: DataGridTable<Data>,
  options: ExportCsvOptions = {},
): void {
  const text = formatCsv(table, options);
  save(
    /[\u{80}-\u{10FFFF}]/u.test(text) ? `\uFEFF${text}` : text,
    `${options.fileName ?? "data-grid-export"}.csv`,
    "text/csv;charset=utf-8",
  );
}
