import { createMemo } from "solid-js";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridOptions, DataGridRow, DataGridRowSelection } from "#/src/types.ts";

export function createHeldRowSelection<Data extends RowData>(
  options: DataGridOptions<Data>,
): () => { readonly rowSelection: DataGridRowSelection } | undefined {
  return createMemo(() => options.rowSelection && { rowSelection: { ...options.rowSelection } });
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

export function isRange<Data extends RowData>(
  row: DataGridRow<Data>,
  { shiftKey }: { readonly shiftKey: boolean },
): boolean {
  return shiftKey && row.getCanMultiSelect();
}

export function selectRow<Data extends RowData>(
  row: DataGridRow<Data>,
  { checked, shiftKey }: { readonly checked: boolean; readonly shiftKey: boolean },
): void {
  const { table } = row;
  const takesRange = isRange(row, { shiftKey });
  const start = (takesRange ? anchorOf(row) : null) ?? row.id;
  table._lastSelectedRowId = start;
  row.getToggleSelectedHandler()({ target: { checked }, shiftKey: takesRange });
  table._lastSelectedRowId = start;
}

export function selectOnlyRow<Data extends RowData>(row: DataGridRow<Data>): void {
  const chosen = withItsChildren(row).filter((each) => each.getCanSelect());
  const selection: DataGridRowSelection = Object.fromEntries(chosen.map(({ id }) => [id, true]));
  row.table.setRowSelection(selection);
  row.table._lastSelectedRowId = row.id;
}
