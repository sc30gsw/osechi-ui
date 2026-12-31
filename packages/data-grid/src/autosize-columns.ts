import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridTable } from "#/src/types.ts";

/** Options for `autosizeColumns`. */
export type AutosizeColumnsOptions = {
  /** The ids of the columns to measure. Default: all visible leaf columns. */
  columnIds?: readonly string[];
  /** Whether to include header cells when measuring widths. Default: `true`. */
  includeHeaders?: boolean;
  /** The greatest width to assign, in pixels. Default: `500`. */
  maxWidth?: number;
  /** The least width to assign, in pixels. Default: `50`. */
  minWidth?: number;
};

const gridSelector = 'table, [role="grid"]';
const scrollContainerSelector = "[data-dg-scroll]";
const excludedRowSelector =
  "[data-expanded-row], [data-empty-row], [data-skeleton-row], [data-group-row]";

function isOwnedBy(container: HTMLElement, element: Element): boolean {
  const owner = element.closest(scrollContainerSelector);
  return owner === null || owner === container;
}

function getGridElement(containerElement: HTMLElement): HTMLElement | null {
  if (containerElement.matches(gridSelector)) return containerElement;
  const scrollContainer = containerElement.matches(scrollContainerSelector)
    ? containerElement
    : containerElement.querySelector<HTMLElement>(scrollContainerSelector);
  if (scrollContainer) {
    const owned = [...scrollContainer.querySelectorAll<HTMLElement>(gridSelector)].find((element) =>
      isOwnedBy(scrollContainer, element),
    );
    if (owned) return owned;
  }
  return containerElement.querySelector<HTMLElement>(gridSelector);
}

function isHeaderCell(cell: HTMLElement): boolean {
  return cell.tagName === "TH" || cell.getAttribute("role") === "columnheader";
}

function isSpanningCell(cell: HTMLElement): boolean {
  return Number(cell.getAttribute("colspan") ?? cell.getAttribute("aria-colspan") ?? 1) > 1;
}

function collectColumnCells(
  grid: HTMLElement,
  columnIds: readonly string[],
  includeHeaders: boolean,
): HTMLElement[][] {
  const groupIndexById = new Map(columnIds.map((id, index) => [id, index]));
  const cellGroups: HTMLElement[][] = columnIds.map(() => []);
  for (const cell of grid.querySelectorAll<HTMLElement>("[data-column-id]")) {
    const columnId = cell.getAttribute("data-column-id");
    const groupIndex = columnId === null ? undefined : groupIndexById.get(columnId);
    const excludedRow = cell.closest(excludedRowSelector);
    if (
      groupIndex === undefined ||
      cell.closest(gridSelector) !== grid ||
      (excludedRow !== null && grid.contains(excludedRow)) ||
      (!includeHeaders && isHeaderCell(cell)) ||
      isSpanningCell(cell)
    ) {
      continue;
    }
    cellGroups[groupIndex]?.push(cell);
  }
  return cellGroups;
}

function toTableCell(clone: HTMLElement): HTMLElement {
  if (clone.tagName === "TD" || clone.tagName === "TH") return clone;
  const wrapper = document.createElement("td");
  wrapper.style.cssText = "padding:0;border:0;";
  wrapper.appendChild(clone);
  return wrapper;
}

function groupCellsByRow(
  cellGroups: readonly HTMLElement[][],
): Map<Element | null, (HTMLElement | undefined)[]> {
  const sourceRows = new Map<Element | null, (HTMLElement | undefined)[]>();
  for (const [groupIndex, cells] of cellGroups.entries()) {
    for (const cell of cells) {
      const sourceRow = cell.parentElement;
      const rowCells = sourceRows.get(sourceRow) ?? Array.from({ length: cellGroups.length });
      rowCells[groupIndex] ??= cell;
      sourceRows.set(sourceRow, rowCells);
    }
  }
  return sourceRows;
}

function cloneMeasuredCell(cell: HTMLElement | undefined): HTMLElement {
  if (!cell) {
    const placeholder = document.createElement("td");
    placeholder.style.cssText = "padding:0;border:0;width:0;min-width:0;";
    return placeholder;
  }
  const clone = cell.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  clone.removeAttribute("colspan");
  clone.removeAttribute("rowspan");
  clone.style.width = "auto";
  clone.style.minWidth = "0";
  clone.style.maxWidth = "none";
  clone.style.position = "static";
  return toTableCell(clone);
}

function measureContentWidths(
  cellGroups: readonly HTMLElement[][],
  host: HTMLElement,
  grid: HTMLElement | null,
): number[] {
  if (!cellGroups.some((cells) => cells.length > 0)) return cellGroups.map(() => 0);

  const sourceRows = groupCellsByRow(cellGroups);
  const measureTable = document.createElement("table");
  measureTable.className = grid instanceof HTMLTableElement ? grid.className : "";
  measureTable.setAttribute("aria-hidden", "true");
  measureTable.style.cssText =
    "position:absolute;visibility:hidden;pointer-events:none;top:0;left:0;width:max-content;table-layout:auto;";

  const tbody = document.createElement("tbody");
  const columnClones: (HTMLElement | undefined)[] = Array.from({ length: cellGroups.length });

  for (const [sourceRow, rowCells] of sourceRows) {
    const row = document.createElement("tr");
    row.className = sourceRow instanceof HTMLElement ? sourceRow.className : "";
    row.style.display = "table-row";
    for (let groupIndex = 0; groupIndex < cellGroups.length; groupIndex += 1) {
      const cell = rowCells[groupIndex];
      const measuredCell = cloneMeasuredCell(cell);
      row.appendChild(measuredCell);
      if (cell) columnClones[groupIndex] ??= measuredCell;
    }
    tbody.appendChild(row);
  }

  measureTable.appendChild(tbody);
  host.appendChild(measureTable);
  try {
    return cellGroups.map((_, groupIndex) =>
      Math.ceil(columnClones[groupIndex]?.getBoundingClientRect().width ?? 0),
    );
  } finally {
    measureTable.remove();
  }
}

/**
 * Measures rendered cell content and sets column sizes to fit it.
 *
 * @param table Table instance of the grid (`store.table`).
 * @param containerElement Grid root element, its scroll container, or the table element itself.
 * @param options Columns to measure and width bounds.
 */
export function autosizeColumns<Data extends RowData>(
  table: DataGridTable<Data>,
  containerElement: HTMLElement,
  options?: AutosizeColumnsOptions,
): void {
  const { columnIds, includeHeaders = true, maxWidth = 500, minWidth = 50 } = options ?? {};
  const columns = columnIds
    ? columnIds.flatMap((id) => {
        const column = table.getColumn(id);
        return column ? [column] : [];
      })
    : table.getVisibleLeafColumns();
  const grid = getGridElement(containerElement);
  const cellGroups = grid
    ? collectColumnCells(
        grid,
        columns.map((column) => column.id),
        includeHeaders,
      )
    : columns.map(() => []);
  const widths = measureContentWidths(cellGroups, grid?.parentElement ?? containerElement, grid);
  const sizing: Record<string, number> = {};
  for (const [index, column] of columns.entries()) {
    if ((cellGroups[index]?.length ?? 0) > 0) {
      sizing[column.id] = Math.min(Math.max(minWidth, widths[index] ?? 0), maxWidth);
    }
  }
  if (Object.keys(sizing).length === 0) return;
  table.setColumnSizing((prev) => ({ ...prev, ...sizing }));
}
