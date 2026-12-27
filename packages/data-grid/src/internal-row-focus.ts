import { createMemo, createSignal } from "solid-js";
import type { Grid, GridParts } from "#/src/internal-grid.ts";
import { rowReachedBy, tabStopOf } from "#/src/internal-row-focus-states.ts";
import type { RowData } from "#/src/internal-table-core.ts";

function focusRow(besides: HTMLTableRowElement, id: string): void {
  const siblings = besides.closest("tbody")?.rows ?? [];
  Array.from(siblings)
    .find(({ dataset }) => dataset.rowId === id)
    ?.focus();
}

export function createRowFocus<Data extends RowData>(grid: Grid<Data>): GridParts<Data> {
  const [held, setHeld] = createSignal<string>();
  const ids = createMemo(() => grid.rows().map(({ id }) => id));
  const tabStop = createMemo(() => tabStopOf(ids(), held()));
  return {
    row: (row) => {
      const isTabStop = createMemo(() => tabStop() === row().id);
      return {
        get tabindex() {
          return isTabStop() ? 0 : -1;
        },
        onFocus: () => setHeld(row().id),
        onKeyDown: (event) => {
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          if (event.key === "Escape") event.currentTarget.blur();
          const reached = rowReachedBy(event.key, row().id, ids());
          if (reached === undefined) return;
          event.preventDefault();
          focusRow(event.currentTarget, reached);
        },
      };
    },
  };
}
