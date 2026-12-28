import { createMemo } from "solid-js";
import type { Grid, GridParts } from "#/src/internal-grid.ts";
import { selectOnlyRow, selectRow } from "#/src/internal-row-selection.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import { utilityOf } from "#/src/internal-utility-columns.ts";
import type { DataGridRow } from "#/src/types.ts";

export type SelectionPressProps = {
  /** Selects a row that is clicked, in place of the ones before. Ctrl or Command adds it or takes it away, Shift selects every row up to it, and Space on a row with focus is a click with Ctrl. */
  selectOnRowClick?: boolean;
};

function isRange<Data extends RowData>(
  row: DataGridRow<Data>,
  { shiftKey }: Pick<KeyboardEvent | MouseEvent, "shiftKey">,
): boolean {
  return shiftKey && row.getCanMultiSelect();
}

function showsBoxes<Data extends RowData>({ table }: DataGridRow<Data>): boolean {
  return table.getAllLeafColumns().some((column) => utilityOf(column) === "select");
}

function toggleRow<Data extends RowData>(
  row: DataGridRow<Data>,
  event: KeyboardEvent | MouseEvent,
): void {
  const shiftKey = isRange(row, event);
  selectRow(row, { checked: shiftKey || !row.getIsSelected(), shiftKey });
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
        onClick: (event) => {
          if (!takesPress(row())) return;
          if (event.ctrlKey || event.metaKey || isRange(row(), event)) toggleRow(row(), event);
          else selectOnlyRow(row());
        },
        onKeyDown: (event) => {
          if (event.key !== " " || !takesPress(row())) return;
          event.preventDefault();
          toggleRow(row(), event);
        },
      };
    },
  };
}
