import { callHandler, createRovingItems } from "@osechi/core/authoring";
import type { Grid, GridParts } from "#/src/internal-grid.ts";
import type { RowData } from "#/src/internal-table-core.ts";

export function createRowFocus<Data extends RowData>(grid: Grid<Data>): GridParts<Data> {
  const rovingRow = createRovingItems(() => grid.rows().map(({ id }) => id));
  return {
    row: (row) => {
      const roving = rovingRow(() => row().id);
      return {
        ref: roving.ref,
        get tabindex() {
          return roving.tabindex;
        },
        onKeyDown: (event) => {
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          if (event.key === "Escape") event.currentTarget.blur();
          else callHandler(roving.onKeyDown, event);
        },
      };
    },
  };
}
