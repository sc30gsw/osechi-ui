import { formatCsv } from "#/src/format-csv.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridTable, ExportOptions } from "#/src/types.ts";

/** What `copyToClipboard` copies. `rows: "selected"` copies the page on show while no row is selected. */
export type ClipboardCopyOptions = ExportOptions & {
  /** Whether the first line holds the names of the columns. Default `false`. */
  includeHeaders?: boolean | undefined;
};

/**
 * Copies the rows of a grid, with a tab between two values, so that they paste into the cells of a
 * spreadsheet.
 *
 * ```tsx
 * <Button onClick={() => copyToClipboard(grid.table, { rows: "selected" })}>Copy</Button>;
 * ```
 *
 * @param table The table of the grid, `store.table`.
 * @param options The rows and the columns to copy.
 * @returns A promise that is rejected when the browser refuses the copy.
 */
export async function copyToClipboard<Data extends RowData>(
  table: DataGridTable<Data>,
  options: ClipboardCopyOptions = {},
): Promise<void> {
  const isNothingSelected =
    options.rows === "selected" &&
    !Object.values(table.atoms.rowSelection.get()).some((isSelected) => isSelected);
  await navigator.clipboard.writeText(
    formatCsv(table, {
      columns: options.columns,
      includeHeaders: options.includeHeaders ?? false,
      rows: isNothingSelected ? "page" : options.rows,
      valueFormatter: options.valueFormatter,
      delimiter: "\t",
    }),
  );
}
