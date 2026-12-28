import { createMemo } from "solid-js";
import type { RowData, TableOptions } from "#/src/internal-table-core.ts";
import type {
  DataGridFeatures,
  DataGridOptions,
  DataGridRow,
  DataGridRowSelection,
} from "#/src/types.ts";

export function createRowSelectionOptions<Data extends RowData>(
  options: DataGridOptions<Data>,
): Partial<TableOptions<DataGridFeatures, Data>> {
  const rowSelection = createMemo(() => options.rowSelection && { ...options.rowSelection });
  return {
    get enableMultiRowSelection() {
      return options.enableMultiRowSelection;
    },
    get enableRowSelection() {
      return options.enableRowSelection;
    },
    get enableSubRowSelection() {
      return options.enableSubRowSelection;
    },
    get onRowSelectionChange() {
      return options.onRowSelectionChange;
    },
    get state() {
      const held = rowSelection();
      return held && { rowSelection: held };
    },
  };
}

function isShown<Data extends RowData>(row: DataGridRow<Data>): boolean {
  return row.table.getRowsInDisplayOrder()[row.getDisplayIndex()]?.id === row.id;
}

function anchorOf<Data extends RowData>({ table }: DataGridRow<Data>): string | null {
  const last = table.getRowsInDisplayOrder().find(({ id }) => id === table._lastSelectedRowId);
  return (last ?? table.getSelectedRowModel().rows.findLast(isShown))?.id ?? null;
}

function withItsChildren<Data extends RowData>(row: DataGridRow<Data>): DataGridRow<Data>[] {
  const takesChildren = row.getCanMultiSelect() && row.getCanSelectSubRows();
  return [row, ...(takesChildren ? row.subRows.flatMap(withItsChildren) : [])];
}

export function selectRow<Data extends RowData>(
  row: DataGridRow<Data>,
  { checked, shiftKey }: { readonly checked: boolean; readonly shiftKey: boolean },
): void {
  const { table } = row;
  const anchor = shiftKey ? anchorOf(row) : null;
  table._lastSelectedRowId = anchor;
  row.getToggleSelectedHandler()({ target: { checked }, shiftKey });
  if (anchor !== null) table._lastSelectedRowId = anchor;
}

export function selectOnlyRow<Data extends RowData>(row: DataGridRow<Data>): void {
  const chosen = withItsChildren(row).filter((each) => each.getCanSelect());
  const selection: DataGridRowSelection = Object.fromEntries(chosen.map(({ id }) => [id, true]));
  row.table.setRowSelection(selection);
  row.table._lastSelectedRowId = row.id;
}
