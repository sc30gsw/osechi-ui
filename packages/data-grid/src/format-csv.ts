import { type Exported, textOf, valuesOf } from "#/src/internal-exported.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridTable, ExportOptions } from "#/src/types.ts";

/** What `exportToCsv` and `formatCsv` write, and how. */
export type ExportCsvOptions = ExportOptions & {
  /** The name of the file, without `.csv`. Default `data-grid-export`. */
  fileName?: string | undefined;
  /** What stands between two values. Default `,`. */
  delimiter?: string | undefined;
  /** Whether the first line holds the names of the columns. Default `true`. */
  includeHeaders?: boolean | undefined;
};

function linesOf(exported: Exported, delimiter: string, withHeaders: boolean): string {
  const quoted = (value: unknown) => {
    const text = textOf(value);
    return ['"', "\n", "\r", delimiter].some((special) => text.includes(special))
      ? `"${text.replaceAll('"', '""')}"`
      : text;
  };
  const lineOf = (values: readonly unknown[]) => values.map(quoted).join(delimiter);
  const lines = exported.rows.map(lineOf);
  if (withHeaders) lines.unshift(lineOf(exported.headers));
  return lines.join("\n");
}

/**
 * Writes the rows of a grid as CSV text.
 *
 * A spreadsheet runs a text that starts with `=`, `+`, `-` or `@` as a formula. Give a
 * `valueFormatter` that puts `'` before such a text when other people wrote it.
 *
 * ```ts
 * const text = formatCsv(grid.table, { columns: ["name", "age"], delimiter: ";" });
 * ```
 *
 * @param table The table of the grid, `store.table`.
 * @param options The rows and the columns to write, and how.
 */
export function formatCsv<Data extends RowData>(
  table: DataGridTable<Data>,
  options: ExportCsvOptions = {},
): string {
  return linesOf(
    valuesOf(table, options),
    options.delimiter ?? ",",
    options.includeHeaders ?? true,
  );
}
