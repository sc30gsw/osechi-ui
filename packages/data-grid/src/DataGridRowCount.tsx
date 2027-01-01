import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";
import { withCounts } from "#/src/internal-labels.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridRowCount: DataGridRowCountProps;
  }
}

const styles = stylex.create({
  root: { color: tokens["--osechi-color-text"], whiteSpace: "nowrap" },
});

export type DataGridRowCountProps = ElementProps<"span", typeof styles, { children?: never }>;

const defaults = defaultsOf<DataGridRowCountProps>("DataGridRowCount")({});

/** The number of rows, and of those that the filters leave, in a `DataGrid`. */
export function DataGridRowCount(rawProps: DataGridRowCountProps) {
  const props = withDefaults(defaults, rawProps);
  const grid = useDataGrid("DataGrid.RowCount");
  const { root } = createParts("DataGridRowCount", styles, props, {
    carried: grid.carried({ root: "rowCount" }),
  });
  const text = () => {
    const { total, filtered, loaded } = grid.getRowCounts();
    const count = total ?? `${loaded}+`;
    if (filtered !== null && filtered !== total) {
      return withCounts(grid.label("rowCountFiltered"), { count, filtered });
    }
    return withCounts(grid.label(count === 1 ? "rowCountOne" : "rowCount"), { count });
  };
  return <span {...root}>{text()}</span>;
}

DataGridRowCount.classes = { root: stableClass("DataGridRowCount", "root") };
DataGridRowCount.extend = extend<DataGridRowCountProps>;
DataGridRowCount.withProps = withProps(DataGridRowCount);
