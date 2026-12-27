import { callHandler, createRovingItems } from "@osechi/core/authoring";
import type { GridParts } from "#/src/internal-grid.ts";
import type { RowData } from "#/src/internal-table-core.ts";

export function createRowFocus<Data extends RowData>(): GridParts<Data> {
  const rovingRow = createRovingItems();
  return {
    row: (row) => {
      const roving = rovingRow(() => row().id);
      return {
        ref: roving.ref,
        get tabindex() {
          return roving.tabindex;
        },
        onKeyDown: (event) => {
          if (event.key === "Escape") event.currentTarget.blur();
          if (!event.shiftKey) callHandler(roving.onKeyDown, event);
        },
      };
    },
  };
}
