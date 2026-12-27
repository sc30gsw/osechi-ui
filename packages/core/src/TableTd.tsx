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
import { tableLines } from "#/src/table-lines.stylex.ts";

const styles = stylex.create({
  root: {
    backgroundColor: "var(--table-head-cell-background)",
    borderEndEndRadius: { default: 0, ":last-child": "var(--table-heading-bottom-radius, 0)" },
    borderEndStartRadius: { default: 0, ":first-child": "var(--table-heading-bottom-radius, 0)" },
    borderStartEndRadius: { default: 0, ":last-child": "var(--table-heading-top-radius, 0)" },
    borderStartStartRadius: { default: 0, ":first-child": "var(--table-heading-top-radius, 0)" },
    borderTopColor: "var(--table-border-color)",
    borderTopStyle: "solid",
    borderTopWidth: "var(--table-row-border-width, 0px)",
    boxSizing: "border-box",
    paddingBlock: "var(--table-vertical-spacing, var(--table-section-vertical-spacing, 0.75rem))",
    paddingInline: "var(--table-horizontal-spacing)",
    position: "relative",
    "::before": {
      borderInlineColor: "var(--table-border-color)",
      borderInlineEndWidth: { default: 0, [`:is(${tableLines.toTheColumnAfter})`]: "1px" },
      borderInlineStartWidth: { default: 0, [`:is(${tableLines.fromTheColumnBefore})`]: "1px" },
      borderInlineStyle: "solid",
      content: { default: null, [`:is(${tableLines.bordered})`]: '""' },
      insetBlock: 0,
      insetInlineEnd: 0,
      insetInlineStart: "-1px",
      pointerEvents: "none",
      position: "absolute",
    },
  },
});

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
