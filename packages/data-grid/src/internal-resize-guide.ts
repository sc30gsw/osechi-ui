import { createDirection } from "@osechi/core";
import { createEffect, createMemo } from "solid-js";
import { autosizeColumns } from "#/src/autosize-columns.ts";
import type { columnResizingState, RowData } from "#/src/internal-table-core.ts";
import type { DataGridHeader, DataGridStore, DataGridTable } from "#/src/types.ts";

type ActiveResize<Data extends RowData> = {
  readonly header: DataGridHeader<Data>;
  readonly element: HTMLElement | null;
};

type ResizeGuideOptions<Data extends RowData> = {
  readonly store: () => DataGridStore<Data>;
  readonly rootElement: () => HTMLElement | undefined;
  readonly scrollElement: () => HTMLElement | undefined;
};

function leafHeaders<Data extends RowData>(header: DataGridHeader<Data>): DataGridHeader<Data>[] {
  return header.getLeafHeaders().filter((leaf) => leaf.subHeaders.length === 0);
}

function resizableLeafHeaders<Data extends RowData>(
  header: DataGridHeader<Data>,
): DataGridHeader<Data>[] {
  return leafHeaders(header).filter((leaf) => leaf.column.getCanResize());
}

export function hasResizeHandle<Data extends RowData>(
  header: DataGridHeader<Data>,
  withColumnResizing: boolean,
  withLastColumnResizing: boolean | undefined,
  isLast: boolean,
): boolean {
  return (
    withColumnResizing &&
    (!isLast || Boolean(withLastColumnResizing)) &&
    !header.isPlaceholder &&
    header.column.getCanResize() &&
    (header.subHeaders.length === 0 || resizableLeafHeaders(header).length > 0)
  );
}

function resizedHeaderSize<Data extends RowData>(
  table: DataGridTable<Data>,
  header: DataGridHeader<Data>,
  resizing: columnResizingState,
): number {
  const defaults = table.getDefaultColumnDef();
  const leafIds = new Set(leafHeaders(header).map((leaf) => leaf.column.id));
  const deltaOffset = resizing.deltaOffset ?? 0;
  const deltaPercentage = resizing.deltaPercentage ?? 0;
  const entriesCount = resizing.columnSizingStart.length;
  let size = 0;

  for (const [columnId, startSize] of resizing.columnSizingStart) {
    if (!leafIds.has(columnId)) continue;
    const columnDef = table.getColumn(columnId)?.columnDef;
    const nextSize =
      Math.round(
        Math.max(
          startSize > 0 ? startSize + startSize * deltaPercentage : deltaOffset / entriesCount,
          0,
        ) * 100,
      ) / 100;
    size += Math.min(
      Math.max(columnDef?.minSize ?? defaults.minSize ?? 0, nextSize),
      columnDef?.maxSize ?? defaults.maxSize ?? Number.POSITIVE_INFINITY,
    );
  }
  return size;
}

export function createResizeGuide<Data extends RowData>(options: ResizeGuideOptions<Data>) {
  const { dir } = createDirection();
  let active: ActiveResize<Data> | null = null;
  let guideElement: HTMLDivElement | undefined;

  const table = () => options.store().table;
  const resizing = () => table().atoms.columnResizing.get();
  const isResizing = createMemo(
    () => options.store().withColumnResizing && Boolean(resizing()?.isResizingColumn),
  );

  createEffect(
    () => {
      const shown = isResizing();
      const state = resizing();
      const mode = table().options.columnResizeMode ?? "onEnd";
      const resizeDir = table().options.columnResizeDirection ?? "ltr";
      const layoutDir = dir();
      const resizedSize =
        shown && state?.isResizingColumn && mode === "onEnd" && active?.header
          ? resizedHeaderSize(table(), active.header, state)
          : null;
      return { active: shown, state, mode, resizeDir, layoutDir, resizedSize };
    },
    ({ active: shown, state, mode, resizeDir, layoutDir, resizedSize }) => {
      const root = options.rootElement();
      if (!shown || !state?.isResizingColumn || !root || !guideElement || !active?.element) {
        if (!shown) active = null;
        return;
      }
      const rect = active.element.getBoundingClientRect();
      const edge = layoutDir === "rtl" ? rect.left : rect.right;
      let x = edge;
      if (mode === "onEnd" && resizedSize !== null) {
        x += (resizedSize - (state.startSize ?? 0)) * (resizeDir === "rtl" ? -1 : 1);
      }
      const rootRect = root.getBoundingClientRect();
      const bounds = options.scrollElement()?.getBoundingClientRect() ?? rootRect;
      guideElement.style.left = `${x - rootRect.left - root.clientLeft}px`;
      guideElement.style.top = `${bounds.top - rootRect.top - root.clientTop}px`;
      guideElement.style.height = `${bounds.height}px`;
    },
  );

  const handleProps = (header: DataGridHeader<Data>) => {
    const start = (event: PointerEvent | TouchEvent) => {
      event.stopPropagation();
      const target = event.currentTarget as HTMLElement | null;
      active = { header, element: target?.parentElement ?? null };
      header.getResizeHandler()(event);
      if (header.subHeaders.length > 0) {
        const leaves = resizableLeafHeaders(header);
        if (leaves.length < header.colSpan) {
          const columnSizingStart = leaves.map((leaf): [string, number] => [
            leaf.column.id,
            leaf.column.getSize(),
          ]);
          const startSize = columnSizingStart.reduce((sum, [, width]) => sum + width, 0);
          table().setColumnResizing((current) =>
            current.isResizingColumn === header.column.id
              ? { ...current, columnSizingStart, startSize }
              : current,
          );
        }
      }
    };

    return {
      onPointerDown: (event: PointerEvent) => {
        if (event.pointerType === "touch") {
          event.stopPropagation();
          return;
        }
        start(event);
      },
      onTouchStart: start,
      onClick: (event: MouseEvent) => event.stopPropagation(),
      onDblClick: (event: MouseEvent) => {
        event.stopPropagation();
        const target = event.currentTarget as HTMLElement | null;
        const container =
          target?.closest<HTMLElement>('table, [role="grid"]') ?? options.rootElement();
        if (!container) return;
        autosizeColumns(table(), container, {
          columnIds: resizableLeafHeaders(header).map((leaf) => leaf.column.id),
        });
      },
    };
  };

  return {
    isResizing,
    guideRef: (element: HTMLDivElement) => {
      guideElement = element;
    },
    handleProps,
  };
}
