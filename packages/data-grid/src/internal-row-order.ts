import { createReorderItems } from "@osechi/core/authoring";
import { type Accessor, createEffect, createMemo, createRenderEffect, untrack } from "solid-js";
import { deepestFocusIn } from "#/src/internal-kept-focus.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import { utilityOf } from "#/src/internal-utility-columns.ts";
import type { DataGridLabels, DataGridRow, DataGridStore } from "#/src/types.ts";

const rowHandle = "[data-row-handle]";

type RowOrderParts<Data extends RowData> = {
  readonly store: Accessor<DataGridStore<Data>>;
  readonly rows: Accessor<readonly DataGridRow<Data>[]>;
  readonly region: () => HTMLElement | undefined;
  readonly labels: () => Partial<DataGridLabels> | undefined;
};

type KeptRow<Data extends RowData> = {
  readonly element: Element;
  readonly record: Data;
  readonly index: number;
  readonly isStep: boolean;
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

export function createRowOrder<Data extends RowData>(parts: RowOrderParts<Data>) {
  const isOn = () => parts.store().withRowReorder && parts.store().onRowOrderChange !== undefined;
  let kept: KeptRow<Data> | undefined;
  let isStep = false;
  const focusedRow = (order: readonly string[]): KeptRow<Data> | undefined => {
    const table = parts.region();
    const element = table && deepestFocusIn(table);
    const id = element?.closest<HTMLElement>("[data-row-id]")?.dataset["rowId"];
    const row = parts.rows().find((each) => each.id === id);
    if (!element?.matches(`[data-row-id], ${rowHandle}`) || !row) return undefined;
    return { element, record: row.original, index: order.indexOf(row.id), isStep };
  };
  const items = createReorderItems({
    keys: () => (isOn() ? parts.rows().map(({ id }) => id) : []),
    onMove: (order) => {
      kept = untrack(() => focusedRow(order));
      const inOrder = untrack(() =>
        placedInOrder(parts.store().table.getCoreRowModel().rows, order),
      );
      parts.store().onRowOrderChange?.(inOrder.map(({ original }) => original));
    },
    label: (key) => untrack(() => nameOf(parts.rows().find(({ id }) => id === key))),
    message: () => parts.labels()?.rowMoved,
  });
  createRenderEffect(
    parts.rows,
    () => {
      const table = parts.region();
      if (table && deepestFocusIn(table) !== kept?.element) kept = undefined;
    },
    { ssrSource: "client" },
  );
  createEffect(parts.rows, (now) => {
    const before = kept;
    kept = undefined;
    const table = parts.region();
    if (!before || !table) return;
    const row =
      now.find(({ original }) => original === before.record) ??
      (parts.store().table.options.getRowId ? undefined : now[before.index]);
    if (!row) return;
    const element = table.querySelector<HTMLElement>(`[data-row-id="${CSS.escape(row.id)}"]`);
    const isHandle = before.element.matches(rowHandle);
    const target = isHandle ? element?.querySelector<HTMLElement>(rowHandle) : element;
    target?.focus({ preventScroll: true });
    if (before.isStep) element?.scrollIntoView({ block: "nearest" });
  });
  return {
    canMove: (row: DataGridRow<Data>) =>
      isOn() && !(parts.store().withRowPinning && row.getIsPinned()),
    items,
    rows: createMemo(() => (isOn() ? placedInOrder(parts.rows(), items.order()) : parts.rows())),
    step: (row: DataGridRow<Data>, by: 1 | -1) => {
      const index = items.order().indexOf(row.id) + by;
      if (!(index in items.order())) return;
      isStep = true;
      items.move(row.id, index);
      isStep = false;
    },
  };
}
