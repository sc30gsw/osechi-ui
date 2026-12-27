import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tableCellLook } from "#/src/table-cell-look.ts";
import { useTable } from "#/src/table-context.ts";

const own = stylex.create({
  root: {
    backgroundColor: "var(--table-head-cell-background)",
  },
});

const styles = withSharedLook(tableCellLook, own);

export type TableTdProps = ElementProps<"td", typeof styles>;

const defaults = defaultsOf<TableTdProps>("TableTd")({});

export function TableTd(rawProps: TableTdProps) {
  const props = withDefaults(defaults, rawProps);
  const table = useTable("Table.Td");
  const { root } = createParts("TableTd", styles, props, {
    mod: () => ({ withColumnBorder: table.withColumnBorders() }),
    carried: table.carried({ root: "td" }),
  });
  return <td {...root} />;
}

TableTd.classes = { root: stableClass("TableTd", "root") };
TableTd.extend = extend<TableTdProps>;
TableTd.withProps = withProps(TableTd);
