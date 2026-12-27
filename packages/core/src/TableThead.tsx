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
    "--table-head-cell-background": "var(--table-head-background)",
    "--table-head-radius": "var(--table-head-corner)",
    "--table-heading-background": "var(--table-head-background)",
    "--table-heading-tick-size": "1rem",
    "--table-section-vertical-spacing": "0.625rem",
    backgroundColor: { default: null, "[data-sticky]": "var(--table-sticky-head-background)" },
    boxSizing: "border-box",
    clipPath: { default: null, "[data-sticky]": "var(--table-sticky-head-clip)" },
    position: { default: null, "[data-sticky]": "sticky" },
    top: { default: null, "[data-sticky]": "var(--table-sticky-header-offset)" },
    zIndex: { default: null, "[data-sticky]": 3 },
  },
});

export type TableTheadProps = ElementProps<"thead", typeof styles>;

const defaults = defaultsOf<TableTheadProps>("TableThead")({});

export function TableThead(rawProps: TableTheadProps) {
  const props = withDefaults(defaults, rawProps);
  const table = useTable("Table.Thead");
  const { root } = createParts("TableThead", styles, props, {
    mod: () => ({ sticky: table.stickyHeader() }),
    carried: table.carried({ root: "thead" }),
  });
  return <thead {...root} />;
}

TableThead.classes = { root: stableClass("TableThead", "root") };
TableThead.extend = extend<TableTheadProps>;
TableThead.withProps = withProps(TableThead);
