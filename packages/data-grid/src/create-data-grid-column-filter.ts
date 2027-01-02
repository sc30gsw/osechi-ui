import { columnLabelOf } from "#/src/internal-column-label.ts";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";
import { isBlank } from "#/src/internal-filtering.ts";
import type { DataGridColumnFilter } from "#/src/types.ts";

/**
 * Reads and changes the filter of one column, for a control of your own in a `DataGrid`.
 *
 * ```tsx
 * const city = createDataGridColumnFilter<string>(() => "city");
 * <input value={city.value ?? ""} onInput={(event) => city.setValue(event.currentTarget.value)} />;
 * ```
 *
 * @param columnId Gives the id of the column. An id that the grid does not know throws.
 */
export function createDataGridColumnFilter<Value = unknown>(
  columnId: () => string,
): DataGridColumnFilter<Value> {
  const grid = useDataGrid("createDataGridColumnFilter");
  const column = () => {
    const found = grid.columnOf(columnId());
    if (found === undefined) throw new Error(`The DataGrid has no column "${columnId()}".`);
    return found;
  };
  const setValue = (value: Value | undefined) => grid.setColumnFilter(columnId(), value);
  return {
    get column() {
      return column();
    },
    get label() {
      return columnLabelOf(column());
    },
    get value() {
      return grid.getColumnFilterValue(columnId()) as Value | undefined;
    },
    get active() {
      return !isBlank(grid.getColumnFilterValue(columnId()));
    },
    setValue,
    clear: () => setValue(undefined),
    getFacetedUniqueValues: () => grid.getFacetedUniqueValues(columnId()),
    getFacetedMinMaxValues: () => grid.getFacetedMinMaxValues(columnId()),
  };
}
