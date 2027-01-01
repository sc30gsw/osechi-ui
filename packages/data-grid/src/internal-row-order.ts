import { createReorderItems } from "@osechi/core/authoring";
import { type Accessor, createEffect, createMemo, untrack } from "solid-js";
import { deepestFocusIn } from "#/src/internal-kept-focus.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import { utilityOf } from "#/src/internal-utility-columns.ts";
import type { DataGridLabels, DataGridRow, DataGridStore } from "#/src/types.ts";

const rowHandle = "[data-row-handle]";

type RowOrderParts<Data extends RowData> = {
  readonly store: Accessor<DataGridStore<Data>>;
  readonly region: () => HTMLElement | undefined;
  readonly labels: () => Partial<DataGridLabels> | undefined;
};

export type RowOrder<Data extends RowData> = ReturnType<typeof createRowOrder<Data>>;

function placedInOrder<Data extends RowData>(
  rows: readonly DataGridRow<Data>[],
  order: readonly string[],
): DataGridRow<Data>[] {
  const rowOf = new Map(rows.map((row) => [row.id, row]));
  const moved = new Set(order);
  const inOrder = order.flatMap((id) => rowOf.get(id) ?? []).values();
  return rows.map((row) => (moved.has(row.id) ? inOrder.next().value : undefined) ?? row);
}

function nameOf<Data extends RowData>(row: DataGridRow<Data> | undefined): string | undefined {
  const cell = row?.getVisibleCells().find(({ column }) => utilityOf(column) === undefined);
  const value = cell?.getValue();
  return typeof value === "string" || typeof value === "number" ? String(value) : undefined;
}

export function createRowOrder<Data extends RowData>({
  store,
  region,
  labels,
}: RowOrderParts<Data>) {
  const rows = () => store().table.getRowModel().rows;
  const canMove = () => store().withRowReorder && store().onRowOrderChange !== undefined;
  let focusedRecord: { readonly record: Data; readonly isHandle: boolean } | undefined;
  const focusedIn = (table: HTMLElement | undefined): typeof focusedRecord => {
    const focused = table && deepestFocusIn(table);
    const id = focused?.closest<HTMLElement>("[data-row-id]")?.dataset["rowId"];
    const row = rows().find((each) => each.id === id);
    return row && { record: row.original, isHandle: focused?.matches(rowHandle) === true };
  };
  const items = createReorderItems({
    keys: () => (canMove() ? rows().map(({ id }) => id) : []),
    onMove: (order) => {
      focusedRecord = untrack(() => focusedIn(region()));
      const inOrder = untrack(() => placedInOrder(store().table.getCoreRowModel().rows, order));
      store().onRowOrderChange?.(inOrder.map(({ original }) => original));
    },
    label: (key) => untrack(() => nameOf(rows().find(({ id }) => id === key))),
    message: () => labels()?.rowMoved,
  });
  createEffect(rows, (now) => {
    const focused = focusedRecord;
    focusedRecord = undefined;
    const row = focused && now.find(({ original }) => original === focused.record);
    if (!row) return;
    const element = region()?.querySelector<HTMLElement>(`[data-row-id="${CSS.escape(row.id)}"]`);
    const target = focused.isHandle ? element?.querySelector<HTMLElement>(rowHandle) : element;
    target?.focus({ preventScroll: true });
  });
  return {
    canMove,
    items,
    /** The rows in the order that the user sees, which a drag changes before the app does. */
    rows: createMemo(() => placedInOrder(rows(), items.order())),
    /** Moves a row one place up or down, and keeps the focus on it. */
    step: (row: DataGridRow<Data>, by: 1 | -1) => {
      const index = items.order().indexOf(row.id) + by;
      if (index in items.order()) items.move(row.id, index);
    },
  };
}
