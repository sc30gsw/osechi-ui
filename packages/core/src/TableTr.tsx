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
import { tokens } from "#/src/tokens.stylex.ts";

const stripeOf = <Rows extends TableStripes>(rows: Rows) =>
  `tbody > [data-striped="${rows}"]:nth-of-type(${rows})` as const;
const stripe = `:is(${stripeOf("odd")}, ${stripeOf("even")})`;
const hovered = ":is(tbody > [data-hover]:hover)";
const canHover = "@media (hover: hover)";

const styles = stylex.create({
  root: {
    "--table-heading-bottom-radius": {
      default: "0px",
      ":is(thead > :only-child)": "var(--table-head-corner)",
    },
    "--table-heading-top-radius": {
      default: "0px",
      ":is(thead > :first-child)": "var(--table-head-corner)",
    },
    "--table-row-border-width": {
      default: "0px",
      "[data-with-row-border]": {
        default: "0.0625rem",
        ":first-child": {
          default: "0px",
          ":is(tfoot > *)": "var(--table-foot-border-width)",
        },
      },
    },
    backgroundColor: {
      default: "transparent",
      [hovered]: {
        default: null,
        [canHover]: "var(--table-highlight-on-hover-color, var(--table-hover))",
      },
      [stripe]: {
        default: "var(--table-striped-color)",
        [hovered]: {
          default: null,
          [canHover]: `var(--table-highlight-on-hover-color, color-mix(in oklab, ${tokens["--osechi-color-text"]} 5%, ${tokens["--osechi-color-fill"]}))`,
        },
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
