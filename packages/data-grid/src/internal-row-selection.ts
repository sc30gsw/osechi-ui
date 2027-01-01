import { createMemo } from "solid-js";
import type { RowData } from "#/src/internal-table-core.ts";
import type {
  DataGridOptions,
  DataGridRow,
  DataGridRowSelection,
  DataGridTable,
} from "#/src/types.ts";

export function createHeldRowSelection<Data extends RowData>(
  options: DataGridOptions<Data>,
): () => { readonly rowSelection: DataGridRowSelection } | undefined {
  return createMemo(() => options.rowSelection && { rowSelection: { ...options.rowSelection } });
}

export function selectedCountOf<Data extends RowData>(table: DataGridTable<Data>): number {
  return Object.values(table.atoms.rowSelection.get()).filter(Boolean).length;
}

function anchorOf<Data extends RowData>(row: DataGridRow<Data>): string | null {
  const shown = row.table.getRowsInDisplayOrder();
  const last = shown.find(({ id }) => id === row.table._lastSelectedRowId);
  const shownIds = new Set(shown.map(({ id }) => id));
  const isShown = ({ id }: DataGridRow<Data>) => shownIds.has(id);
  return (last ?? row.table.getSelectedRowModel().rows.findLast(isShown))?.id ?? null;
}

function withItsChildren<Data extends RowData>(row: DataGridRow<Data>): DataGridRow<Data>[] {
  const takesChildren = row.getCanMultiSelect() && row.getCanSelectSubRows();
  return [row, ...(takesChildren ? row.subRows.flatMap(withItsChildren) : [])];
}

export function isRange<Data extends RowData>(
  row: DataGridRow<Data>,
  press: { readonly shiftKey: boolean },
): boolean {
  return press.shiftKey && row.getCanMultiSelect();
}

function toggleFrom<Data extends RowData>(
  row: DataGridRow<Data>,
  start: string,
  press: { readonly checked: boolean; readonly shiftKey: boolean },
): void {
  row.table._lastSelectedRowId = start;
  row.getToggleSelectedHandler()({
    target: { checked: press.checked },
    shiftKey: isRange(row, press),
  });
  row.table._lastSelectedRowId = start;
}

export function selectRow<Data extends RowData>(
  row: DataGridRow<Data>,
  press: { readonly checked: boolean; readonly shiftKey: boolean },
): void {
  toggleFrom(row, (isRange(row, press) ? anchorOf(row) : null) ?? row.id, press);
}

export function selectOnlyRow<Data extends RowData>(row: DataGridRow<Data>): void {
  const chosen = withItsChildren(row).filter((each) => each.getCanSelect());
  const selection: DataGridRowSelection = Object.fromEntries(chosen.map(({ id }) => [id, true]));
  row.table.setRowSelection(selection);
  row.table._lastSelectedRowId = row.id;
}
