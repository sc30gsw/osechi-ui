import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTable } from "#/src/table-context.ts";

const styles = stylex.create({
  root: {
    "--table-heading-background": "transparent",
    "--table-first-row-border-width": "var(--table-foot-border-width)",
    "--table-section-vertical-spacing": "0.625rem",
    boxSizing: "border-box",
  },
});

export type TableTfootProps = ElementProps<"tfoot", typeof styles>;

const defaults = defaultsOf<TableTfootProps>("TableTfoot")({});

export function TableTfoot(rawProps: TableTfootProps) {
  const props = withDefaults(defaults, rawProps);
  const table = useTable("Table.Tfoot");
  const { root } = createParts("TableTfoot", styles, props, {
    carried: table.carried({ root: "tfoot" }),
  });
  return <tfoot {...root} />;
}

TableTfoot.classes = { root: stableClass("TableTfoot", "root") };
TableTfoot.extend = extend<TableTfootProps>;
TableTfoot.withProps = withProps(TableTfoot);
