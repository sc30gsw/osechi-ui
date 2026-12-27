import type { Grid, GridParts } from "#/src/internal-grid.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridCell, DataGridRow } from "#/src/types.ts";

export type PressProps<Data extends RowData> = {
  /** Runs when a row is clicked, and when Enter is pressed while the row has focus. */
  onRowClick?: (row: DataGridRow<Data>, event: MouseEvent | KeyboardEvent) => void;
  onRowDoubleClick?: (row: DataGridRow<Data>, event: MouseEvent) => void;
  onCellClick?: (cell: DataGridCell<Data>, event: MouseEvent) => void;
};

export function createPresses<Data extends RowData>(
  grid: Grid<Data, PressProps<Data>>,
): GridParts<Data> {
  return {
    row: (row) => ({
      onClick: (event) => grid.props.onRowClick?.(row(), event),
      onDblClick: (event) => grid.props.onRowDoubleClick?.(row(), event),
      onKeyDown: (event) => {
        if (event.key === "Enter") grid.props.onRowClick?.(row(), event);
      },
    }),
    cell: (cell) => ({ onClick: (event) => grid.props.onCellClick?.(cell(), event) }),
  };
}
