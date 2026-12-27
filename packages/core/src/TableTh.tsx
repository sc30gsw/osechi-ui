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
import { tokens } from "#/src/tokens.stylex.ts";

const inTheHeadOrFoot = ":is(thead > tr > *, tfoot > tr > *)";

const styles = stylex.create({
  root: {
    backgroundColor: "var(--table-heading-background)",
    borderEndEndRadius: { default: 0, ":last-child": "var(--table-heading-bottom-radius, 0)" },
    borderEndStartRadius: { default: 0, ":first-child": "var(--table-heading-bottom-radius, 0)" },
    borderStartEndRadius: { default: 0, ":last-child": "var(--table-heading-top-radius, 0)" },
    borderStartStartRadius: { default: 0, ":first-child": "var(--table-heading-top-radius, 0)" },
    borderTopColor: "var(--table-border-color)",
    borderTopStyle: "solid",
    borderTopWidth: "var(--table-row-border-width, 0px)",
    boxSizing: "border-box",
    color: { default: "inherit", [inTheHeadOrFoot]: tokens["--osechi-color-muted"] },
    fontSize: { default: "inherit", [inTheHeadOrFoot]: tokens["--osechi-font-size-xs"] },
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: { default: "inherit", [inTheHeadOrFoot]: tokens["--osechi-line-height-xs"] },
    paddingBlock: "var(--table-vertical-spacing, var(--table-section-vertical-spacing, 0.75rem))",
    paddingInline: "var(--table-horizontal-spacing)",
    position: "relative",
    textAlign: "start",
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
    "::after": {
      backgroundColor: "var(--table-border-color)",
      content: { default: null, ":not([data-with-column-border]):not(:first-child)": '""' },
      height: "var(--table-heading-tick-size, 0)",
      insetInlineStart: "-1px",
      pointerEvents: "none",
      position: "absolute",
      top: "50%",
      transform: "translateY(-50%)",
      width: "1px",
    },
  },
});

export type TableThProps = ElementProps<"th", typeof styles>;

const defaults = defaultsOf<TableThProps>("TableTh")({});

export function TableTh(rawProps: TableThProps) {
  const props = withDefaults(defaults, rawProps);
  const table = useTable("Table.Th");
  const { root } = createParts("TableTh", styles, props, {
    mod: () => ({ withColumnBorder: table.withColumnBorders() }),
    carried: table.carried({ root: "th" }),
  });
  return <th {...root} />;
}

TableTh.classes = { root: stableClass("TableTh", "root") };
TableTh.extend = extend<TableThProps>;
TableTh.withProps = withProps(TableTh);
