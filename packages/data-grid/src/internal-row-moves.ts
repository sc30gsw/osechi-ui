import type { Grid, GridParts } from "#/src/internal-grid.ts";
import type { RowData } from "#/src/internal-table-core.ts";

const steps: Readonly<Record<string, 1 | -1>> = { ArrowDown: 1, ArrowUp: -1 };

export function createRowMoves<Data extends RowData>({ order }: Grid<Data>): GridParts<Data> {
  return {
    row: (row) => ({
      get "aria-keyshortcuts"() {
        return order.canMove() ? "Alt+ArrowUp Alt+ArrowDown" : undefined;
      },
      get "data-dragging"() {
        return order.items.isDragging(row().id) ? "" : undefined;
      },
      get "data-moving"() {
        return order.items.isMoving(row().id) ? "" : undefined;
      },
      onKeyDown: (event) => {
        const by = steps[event.key];
        if (by === undefined || !order.canMove()) return;
        if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        order.step(row(), by);
      },
    }),
  };
}
