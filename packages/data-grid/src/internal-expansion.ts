import { createMemo } from "solid-js";
import type { Grid, GridParts } from "#/src/internal-grid.ts";
import type { RowData, TableOptions } from "#/src/internal-table-core.ts";
import { utilityOf } from "#/src/internal-utility-columns.ts";
import type {
  DataGridColumn,
  DataGridFeatures,
  DataGridOptions,
  DataGridRow,
  DataGridStore,
} from "#/src/types.ts";

type Expansion<Data extends RowData> = {
  readonly expandsRows: () => boolean;
  readonly isTree: () => boolean;
  readonly options: Partial<TableOptions<DataGridFeatures, Data>>;
};

export type ExpansionPressProps = {
  /** Opens or closes a row that can expand when it is clicked, but not on a control in it, nor with Ctrl, Cmd or Shift. Enter on a row with focus does so without it. */
  expandOnRowClick?: boolean;
};

const everyRowExpands = () => true;
const noRowExpands = () => false;

const controls =
  'a, button, input, label, select, summary, textarea, [contenteditable], [role="button"], [role="option"], [role="slider"]';

function isOnControl(row: HTMLElement, target: Element): boolean {
  const control = target.closest(controls);
  return !row.contains(target) || (control !== null && row.contains(control));
}

export function createExpansion<Data extends RowData>(
  options: DataGridOptions<Data>,
  has: { readonly subRows: () => boolean; readonly pages: () => boolean },
): Expansion<Data> {
  const isTree = createMemo(has.subRows);
  const isRowExpanded = (row: DataGridRow<Data>) => {
    const expanded = row.table.atoms.expanded.get();
    return row.getCanExpand() && (expanded === true || expanded[row.id] === true);
  };
  const expandsRows = createMemo(
    () =>
      options.withRowExpansion ??
      (isTree() || options.expanded !== undefined || options.onExpandedChange !== undefined),
  );
  const held = createMemo(
    () =>
      options.expanded && {
        expanded: options.expanded === true ? (true as const) : { ...options.expanded },
      },
  );
  return {
    expandsRows,
    isTree,
    options: {
      get getRowCanExpand() {
        if (!expandsRows()) return noRowExpands;
        return options.getRowCanExpand ?? (isTree() ? undefined : everyRowExpands);
      },
      getIsRowExpanded: isRowExpanded,
      get manualExpanding() {
        return expandsRows() ? options.manualExpanding : true;
      },
      get paginateExpandedRows() {
        return !(options.paginateExpandedRows === false && has.pages());
      },
      get state() {
        return held();
      },
    },
  };
}

export function treeColumnOf<Data extends RowData>(
  store: DataGridStore<Data>,
  columns: readonly DataGridColumn<Data>[],
): string | undefined {
  if (!store.withTreeData) return undefined;
  return columns.find((column) => utilityOf(column) === undefined)?.id;
}

export function countShown<Data extends RowData>(
  rows: readonly DataGridRow<Data>[],
  isCounted: (row: DataGridRow<Data>) => boolean,
): number {
  return rows.reduce(
    (count, row) =>
      count +
      Number(isCounted(row)) +
      (row.subRows.length > 0 && row.getIsExpanded() ? countShown(row.subRows, isCounted) : 0),
    0,
  );
}

export function createExpansionPresses<Data extends RowData>(
  grid: Grid<Data, ExpansionPressProps>,
): GridParts<Data> {
  const canToggle = (row: DataGridRow<Data>) => grid.expandsRows() && row.getCanExpand();
  return {
    row: (row) => ({
      get "data-expands-on-press"() {
        return grid.props.expandOnRowClick && canToggle(row()) ? "" : undefined;
      },
      onClick: (event) => {
        if (!grid.props.expandOnRowClick || !canToggle(row())) return;
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (isOnControl(event.currentTarget, event.target)) return;
        row().toggleExpanded();
      },
      onKeyDown: (event) => {
        if (event.key !== "Enter" || !canToggle(row())) return;
        event.preventDefault();
        if (!event.repeat) row().toggleExpanded();
      },
    }),
  };
}
