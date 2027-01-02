import { widthWithinLimits } from "#/src/internal-column-sizing.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import { utilityOf } from "#/src/internal-utility-columns.ts";
import type { DataGridTable } from "#/src/types.ts";

/** Which columns `autosizeColumns` fits, and how narrow and wide they can get. */
export type AutosizeColumnsOptions = {
  /** The ids of the columns to fit. Every visible column unless given. */
  columnIds?: readonly string[] | undefined;
  /** Whether a column is at least as wide as its header. Default `true`. */
  includeHeaders?: boolean | undefined;
  /** The greatest width of a column, in pixels. Default `500`. */
  maxWidth?: number | undefined;
  /** The least width of a column, in pixels. Default `50`. */
  minWidth?: number | undefined;
};

function tableIn(container: HTMLElement): HTMLTableElement | null {
  return container.matches("table")
    ? (container as HTMLTableElement)
    : container.querySelector("table");
}

function withoutNames<Copy extends HTMLElement>(copy: Copy): Copy {
  for (const named of copy.querySelectorAll("[name], [id]")) {
    named.removeAttribute("name");
    named.removeAttribute("id");
  }
  return copy;
}

function naturalWidths(
  drawn: HTMLTableElement,
  isFitted: (cell: HTMLTableCellElement) => boolean,
): Record<string, number> {
  const copy = drawn.cloneNode(false) as HTMLTableElement;
  const fitted = new Map<string, HTMLElement>();
  for (const row of drawn.rows) {
    if (row.matches("[data-empty-row], [data-expanded-row]")) continue;
    const copiedRow = row.cloneNode(false) as HTMLTableRowElement;
    for (const cell of row.cells) {
      const isCounted = isFitted(cell);
      const copiedCell = withoutNames(cell.cloneNode(isCounted) as HTMLTableCellElement);
      if (cell.matches("[data-pinned]")) {
        copiedCell.style.minWidth = "0";
        copiedCell.style.maxWidth = "none";
      }
      copiedRow.append(copiedCell);
      if (isCounted) fitted.set(cell.dataset.columnId ?? "", copiedCell);
    }
    copy.append(copiedRow);
  }
  copy.removeAttribute("id");
  copy.inert = true;
  copy.style.cssText =
    "position:absolute;visibility:hidden;inset:0 auto auto 0;min-width:0;width:max-content;table-layout:auto";
  drawn.after(copy);
  try {
    return Object.fromEntries(
      [...fitted].map(([id, cell]) => [id, Math.ceil(cell.getBoundingClientRect().width)]),
    );
  } finally {
    copy.remove();
  }
}

/**
 * Makes columns as wide as what their cells show, between `minWidth` and `maxWidth` and within the
 * `minSize` and `maxSize` of each. It reads the rows that are on the page now, and leaves a column without a cell there as it is.
 *
 * ```tsx
 * let root!: HTMLDivElement;
 * <Button onClick={() => autosizeColumns(grid.table, root)}>Fit the columns</Button>;
 * <DataGrid ref={root} store={grid} />;
 * ```
 *
 * @param table The table of the grid, `store.table`.
 * @param container The root element of the grid, or its `table` element.
 * @param options The columns to fit and their limits.
 */
export function autosizeColumns<Data extends RowData>(
  table: DataGridTable<Data>,
  container: HTMLElement,
  options: AutosizeColumnsOptions = {},
): void {
  const drawn = tableIn(container);
  if (!drawn) return;
  const ids = new Set(
    options.columnIds ??
      table
        .getVisibleLeafColumns()
        .filter((column) => utilityOf(column) === undefined)
        .map((column) => column.id),
  );
  const natural = naturalWidths(
    drawn,
    (cell) =>
      ids.has(cell.dataset.columnId ?? "") &&
      cell.colSpan === 1 &&
      ((options.includeHeaders ?? true) || cell.tagName !== "TH"),
  );
  const widths = Object.entries(natural).map(([id, width]) => [
    id,
    widthWithinLimits(
      table,
      id,
      Math.min(Math.max(options.minWidth ?? 50, width), options.maxWidth ?? 500),
    ),
  ]);
  if (widths.length === 0) return;
  table.setColumnSizing((before) => ({ ...before, ...Object.fromEntries(widths) }));
}
