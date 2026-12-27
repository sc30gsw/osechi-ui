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
import { type TableStripes, useTable } from "#/src/table-context.ts";

const stripeOf = <Rows extends TableStripes>(rows: Rows) =>
  `[data-striped="${rows}"]:nth-of-type(${rows})` as const;
const stripe = `:is(${stripeOf("odd")}, ${stripeOf("even")})`;
const hovered = "[data-hover]:hover";
const canHover = "@media (hover: hover)";

const styles = stylex.create({
  root: {
    "--table-heading-bottom-radius": {
      default: "0",
      ":only-child": "var(--table-head-radius, 0)",
    },
    "--table-heading-top-radius": { default: "0", ":first-child": "var(--table-head-radius, 0)" },
    "--table-row-border-width": {
      default: "0px",
      "[data-with-row-border]": {
        default: "1px",
        ":first-child": "var(--table-first-row-border-width)",
      },
    },
    backgroundColor: {
      default: "transparent",
      [hovered]: { default: null, [canHover]: "var(--table-row-hover, transparent)" },
      [stripe]: {
        default: "var(--table-row-stripe, transparent)",
        [hovered]: { default: null, [canHover]: "var(--table-row-stripe-hover, transparent)" },
      },
    },
    boxSizing: "border-box",
  },
});

export type TableTrProps = ElementProps<"tr", typeof styles>;

const defaults = defaultsOf<TableTrProps>("TableTr")({});

export function TableTr(rawProps: TableTrProps) {
  const props = withDefaults(defaults, rawProps);
  const table = useTable("Table.Tr");
  const { root } = createParts("TableTr", styles, props, {
    mod: () => ({
      withRowBorder: table.withRowBorders(),
      striped: table.striped(),
      hover: table.highlightOnHover(),
    }),
    carried: table.carried({ root: "tr" }),
  });
  return <tr {...root} />;
}

TableTr.classes = { root: stableClass("TableTr", "root") };
TableTr.extend = extend<TableTrProps>;
TableTr.withProps = withProps(TableTr);
