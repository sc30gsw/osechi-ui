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
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--table-row-hover": "var(--table-highlight-on-hover-color, var(--table-hover))",
    "--table-row-stripe": "var(--table-striped-color)",
    "--table-row-stripe-hover": `var(--table-highlight-on-hover-color, color-mix(in oklab, ${tokens["--osechi-color-text"]} 5%, ${tokens["--osechi-color-fill"]}))`,
    backgroundColor: "var(--table-body-background)",
    boxSizing: "border-box",
    clipPath: "var(--table-body-clip)",
  },
});

export type TableTbodyProps = ElementProps<"tbody", typeof styles>;

const defaults = defaultsOf<TableTbodyProps>("TableTbody")({});

export function TableTbody(rawProps: TableTbodyProps) {
  const props = withDefaults(defaults, rawProps);
  const table = useTable("Table.Tbody");
  const { root } = createParts("TableTbody", styles, props, {
    carried: table.carried({ root: "tbody" }),
  });
  return <tbody {...root} />;
}

TableTbody.classes = { root: stableClass("TableTbody", "root") };
TableTbody.extend = extend<TableTbodyProps>;
TableTbody.withProps = withProps(TableTbody);
