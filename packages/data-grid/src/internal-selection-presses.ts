import { createMemo } from "solid-js";
import type { Grid, GridParts } from "#/src/internal-grid.ts";
import { isRange, selectOnlyRow, selectRow } from "#/src/internal-row-selection.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import { utilityOf } from "#/src/internal-utility-columns.ts";
import type { DataGridRow } from "#/src/types.ts";

export type SelectionPressProps = {
  /** Selects the clicked row alone, in a grid that shows the boxes. Ctrl or Command adds the row or takes it away, and Shift selects every row from the last one pressed. Space on a row with focus adds it or takes it away, and with Shift selects the range. */
  selectOnRowClick?: boolean;
};

function showsBoxes<Data extends RowData>(row: DataGridRow<Data>): boolean {
  return row.table.getAllLeafColumns().some((column) => utilityOf(column) === "select");
}

function toggleRow<Data extends RowData>(
  row: DataGridRow<Data>,
  event: KeyboardEvent | MouseEvent,
): void {
  selectRow(row, {
    checked: isRange(row, event) || !row.getIsSelected(),
    shiftKey: event.shiftKey,
  });
}

export function createSelectionPresses<Data extends RowData>(
  grid: Grid<Data, SelectionPressProps>,
): GridParts<Data> {
  const takesPress = (row: DataGridRow<Data>) =>
    grid.props.selectOnRowClick === true && row.getCanSelect() && showsBoxes(row);
  return {
    row: (row) => {
      const isSelected = createMemo(() => row().getIsSelected());
      return {
        get "data-selected"() {
          return isSelected() ? "" : undefined;
        },
        get "data-takes-press"() {
          return takesPress(row()) ? "" : undefined;
        },
        onClick: (event) => {
          if (!takesPress(row())) return;
          if (event.shiftKey) getSelection()?.removeAllRanges();
          if (event.ctrlKey || event.metaKey || isRange(row(), event)) toggleRow(row(), event);
          else selectOnlyRow(row());
        },
        onKeyDown: (event) => {
          if (event.key !== " " || !takesPress(row())) return;
          event.preventDefault();
          if (!event.repeat) toggleRow(row(), event);
        },
      };
    },
  };
}
