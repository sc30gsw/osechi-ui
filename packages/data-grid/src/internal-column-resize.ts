import { createDirection } from "@osechi/core";
import { createEffect, createSignal } from "solid-js";
import type { columnResizingState, RowData } from "#/src/internal-table-core.ts";
import type { DataGridHeader, DataGridStore, DataGridTable } from "#/src/types.ts";

type ColumnResizeOptions<Data extends RowData> = {
  readonly store: () => DataGridStore<Data>;
  readonly scroller: () => HTMLElement | undefined;
};

type Starts = columnResizingState["columnSizingStart"];

export type ColumnResize<Data extends RowData> = {
  readonly start: (header: DataGridHeader<Data>, element: HTMLElement) => Starts;
  readonly move: (starts: Starts, right: number) => void;
  readonly commit: (starts: Starts, right: number) => void;
  readonly end: () => void;
  readonly isLive: () => boolean;
};

const total = (widths: readonly number[]) => widths.reduce((sum, width) => sum + width, 0);

export function resizableLeaves<Data extends RowData>(
  header: DataGridHeader<Data>,
): DataGridHeader<Data>["column"][] {
  if (header.isPlaceholder || !header.column.getCanResize()) return [];
  return header
    .getLeafHeaders()
    .filter((leaf) => leaf.subHeaders.length === 0 && leaf.column.getCanResize())
    .map((leaf) => leaf.column);
}

function widthsAfter<Data extends RowData>(
  table: DataGridTable<Data>,
  starts: Starts,
  growth: number,
): Record<string, number> {
  const before = total(starts.map(([, width]) => width));
  return Object.fromEntries(
    starts.map(([id, width]) => {
      const share = before > 0 ? width / before : 1 / starts.length;
      const { minSize = 0, maxSize = Infinity } = table.getColumn(id)?.columnDef ?? {};
      const wanted = Math.round((width + growth * share) * 100) / 100;
      return [id, Math.min(Math.max(minSize, wanted), maxSize)];
    }),
  );
}

export function createColumnResize<Data extends RowData>(options: ColumnResizeOptions<Data>) {
  const { dir } = createDirection();
  const [held, setHeld] = createSignal<HTMLElement>();
  let guide: HTMLElement | undefined;
  const table = () => options.store().table;
  const growthOf = (right: number) =>
    table().options.columnResizeDirection === "rtl" ? -right : right;

  createEffect(
    () => {
      const element = held();
      const { columnSizingStart: starts, deltaOffset } = table().atoms.columnResizing.get();
      const after = total(Object.values(widthsAfter(table(), starts, deltaOffset ?? 0)));
      const now = total(starts.map(([id]) => table().getColumn(id)?.getSize() ?? 0));
      return { element, isRtl: dir() === "rtl", growth: after - now };
    },
    ({ element, isRtl, growth }) => {
      const frame = guide?.offsetParent;
      const scroller = options.scroller();
      if (!element || !guide || !frame || !scroller) return;
      const outer = frame.getBoundingClientRect();
      const view = scroller.getBoundingClientRect();
      const header = element.getBoundingClientRect();
      const edge = isRtl ? header.left - growth : header.right + growth;
      Object.assign(guide.style, {
        left: `${edge - outer.left - frame.clientLeft}px`,
        top: `${view.top - outer.top - frame.clientTop}px`,
        height: `${view.height}px`,
      });
    },
  );

  const resize: ColumnResize<Data> = {
    start: (header, element) => {
      const starts = resizableLeaves(header).map((column): [string, number] => [
        column.id,
        column.getSize(),
      ]);
      table().setColumnResizing((before) => ({
        ...before,
        isResizingColumn: header.column.id,
        columnSizingStart: starts,
        startSize: total(starts.map(([, width]) => width)),
        deltaOffset: 0,
        deltaPercentage: 0,
      }));
      setHeld(() => element);
      return starts;
    },
    move: (starts, right) => {
      const deltaOffset = growthOf(right);
      const startSize = total(starts.map(([, width]) => width));
      table().setColumnResizing((before) => ({
        ...before,
        deltaOffset,
        deltaPercentage: startSize > 0 ? deltaOffset / startSize : 0,
      }));
    },
    commit: (starts, right) => {
      const widths = widthsAfter(table(), starts, growthOf(right));
      table().setColumnSizing((before) => ({ ...before, ...widths }));
    },
    end: () => {
      table().resetHeaderSizeInfo(true);
      setHeld(undefined);
    },
    isLive: () => table().options.columnResizeMode === "onChange",
  };
  return {
    ...resize,
    held,
    guideRef: (element: HTMLElement) => {
      guide = element;
    },
  };
}
