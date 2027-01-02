import { createMemo } from "solid-js";
import type { Grid, GridParts } from "#/src/internal-grid.ts";
import type { RowData } from "#/src/internal-table-core.ts";

const steps = { ArrowDown: 1, ArrowUp: -1 } as const;

const isStep = (key: string): key is keyof typeof steps => key in steps;

export function createRowMoves<Data extends RowData>(grid: Grid<Data>): GridParts<Data> {
  return {
    row: (row) => {
      const isMoving = createMemo(() => grid.order.items.isMoving(row().id));
      const isDragging = createMemo(() => grid.order.items.isDragging(row().id));
      return {
        get "aria-keyshortcuts"() {
          return grid.order.canMove(row()) ? "Alt+ArrowUp Alt+ArrowDown" : undefined;
        },
        get "data-dragging"() {
          return isDragging() ? "" : undefined;
        },
        get "data-moving"() {
          return isMoving() ? "" : undefined;
        },
        onKeyDown: (event) => {
          if (!isStep(event.key) || !grid.order.canMove(row())) return;
          if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          event.preventDefault();
          grid.order.step(row(), steps[event.key]);
        },
      };
    },
  };
}
