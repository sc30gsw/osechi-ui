import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import type { OsechiColor } from "#/src/colors.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { TableContent } from "#/src/table-content.tsx";
import {
  type TableCaptionSide,
  TableContext,
  type TablePart,
  type TableStripes,
} from "#/src/table-context.ts";
import { tableVariables } from "#/src/Table.variables.ts";
import { TableCaption } from "#/src/TableCaption.tsx";
import { type TableData, TableDataRenderer } from "#/src/table-data-renderer.tsx";
import { TableScrollContainer } from "#/src/TableScrollContainer.tsx";
import { TableTbody } from "#/src/TableTbody.tsx";
import { TableTd } from "#/src/TableTd.tsx";
import { TableTfoot } from "#/src/TableTfoot.tsx";
import { TableTh } from "#/src/TableTh.tsx";
import { TableThead } from "#/src/TableThead.tsx";
import { TableTr } from "#/src/TableTr.tsx";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const transparent = '[data-variant="transparent"]';
const onATray = `:not(${transparent})`;
const bordered = "[data-with-table-border]";
const underACaption = `${onATray}:has(> [data-side="top"])`;
const cutAtTheTop = `inset(0 round min(2rem, calc(${tokens["--osechi-radius-lg"]} * 2.5)) min(2rem, calc(${tokens["--osechi-radius-lg"]} * 2.5)) 0 0)`;

const styles = stylex.create({
  root: {
    "--table-body-background": {
      default: tokens["--osechi-color-surface"],
      [transparent]: "transparent",
    },
    "--table-body-clip": {
      default: `inset(0 round min(2rem, ${tokens["--osechi-radius-2xl"]}))`,
      [transparent]: "none",
    },
    "--table-border-color": tokens["--osechi-color-separator"],
    "--table-caption-side": "bottom",
    "--table-first-row-border-width": "0px",
    "--table-foot-border-width": { default: "0px", [transparent]: "1px" },
    "--table-head-background": {
      default: "transparent",
      [transparent]: tokens["--osechi-color-surface-secondary"],
    },
    "--table-head-cell-background": "transparent",
    "--table-head-corner": {
      default: "0px",
      [transparent]: `min(2rem, ${tokens["--osechi-radius-2xl"]})`,
    },
    "--table-head-radius": "0px",
    "--table-heading-background": {
      default: "transparent",
      '[data-variant="vertical"]': tokens["--osechi-color-surface-secondary"],
    },
    "--table-heading-bottom-radius": "0px",
    "--table-heading-tick-size": "initial",
    "--table-heading-top-radius": "0px",
    "--table-highlight-on-hover-color": "initial",
    "--table-horizontal-spacing": "1rem",
    "--table-hover": {
      default: `color-mix(in oklab, ${tokens["--osechi-color-surface"]} 40%, ${tokens["--osechi-color-surface-secondary"]})`,
      [transparent]: `color-mix(in oklab, ${tokens["--osechi-color-default"]} 50%, transparent)`,
    },
    "--table-layout": "auto",
    "--table-row-border-width": "0px",
    "--table-row-hover": "initial",
    "--table-row-stripe": "initial",
    "--table-row-stripe-hover": "initial",
    "--table-section-vertical-spacing": "initial",
    "--table-sticky-head-background": {
      default: tokens["--osechi-color-surface-secondary"],
      [transparent]: "transparent",
    },
    "--table-sticky-head-clip": {
      default: "none",
      [underACaption]: `inset(0 round min(2rem, ${tokens["--osechi-radius-2xl"]}) min(2rem, ${tokens["--osechi-radius-2xl"]}) 0 0)`,
    },
    "--table-sticky-header-offset": "0px",
    "--table-striped-color": tokens["--osechi-color-fill"],
    "--table-vertical-spacing": "initial",
    backgroundColor: {
      default: tokens["--osechi-color-surface-secondary"],
      [transparent]: "transparent",
    },
    borderCollapse: "separate",
    borderColor: "var(--table-border-color)",
    borderRadius: {
      default: `min(2rem, calc(${tokens["--osechi-radius-lg"]} * 2.5))`,
      [transparent]: { default: 0, [bordered]: "1.125rem" },
    },
    borderSpacing: 0,
    borderStyle: { default: "none", [bordered]: "solid" },
    borderWidth: "1px",
    boxSizing: "border-box",
    captionSide: "var(--table-caption-side)",
    clipPath: {
      default: null,
      [`${onATray}:has(> thead[data-sticky])`]: { default: cutAtTheTop, [underACaption]: null },
    },
    color: { default: tokens["--osechi-color-text"], [transparent]: "inherit" },
    fontSize: tokens["--osechi-font-size-sm"],
    fontVariantNumeric: { default: null, "[data-tabular-nums]": "tabular-nums" },
    lineHeight: tokens["--osechi-line-height-sm"],
    paddingBottom: { default: "0.25rem", [transparent]: { default: 0, [bordered]: "0.375rem" } },
    paddingInline: { default: "0.25rem", [transparent]: { default: 0, [bordered]: "0.375rem" } },
    paddingTop: {
      default: "0.25rem",
      [`${onATray}:has(> thead)`]: 0,
      [transparent]: { default: 0, [bordered]: "0.375rem" },
    },
    tableLayout: "var(--table-layout)",
    width: "100%",
  },
});

export type TableProps = ElementProps<
  "table",
  typeof styles,
  {
    /** `default` puts the body as a card on a filled tray. `transparent` has no tray and no card, for a table inside a Card. `vertical` is `default` with filled headings in the body, for a table whose first column names its rows. */
    variant?: "default" | "transparent" | "vertical";
    /** The `table-layout` of the table. With `fixed` the first row sets the widths of the columns, and with `auto` the content does. */
    layout?: JSX.CSSProperties["table-layout"];
    /** The side of the table its caption is on. */
    captionSide?: TableCaptionSide;
    /** The colour of every line of the table: a palette, a palette's shade or any CSS colour. */
    borderColor?: OsechiColor;
    /** Draws a line around the table. */
    withTableBorder?: boolean;
    /** Draws a line between the columns, from the top of the table to its bottom. */
    withColumnBorders?: boolean;
    /** Draws a line between the rows, on unless `false`. */
    withRowBorders?: boolean;
    /** The space at the start and the end of each cell: a key of the `spacing` scale, a number of pixels or any CSS length. */
    horizontalSpacing?: VariableProp<typeof tableVariables, "table-horizontal-spacing">;
    /** The space above and below the content of each cell: a key of the `spacing` scale, a number of pixels or any CSS length. */
    verticalSpacing?: VariableProp<typeof tableVariables, "table-vertical-spacing">;
    /** Fills every other row of the body, from the first row with `odd` or `true` and from the second with `even`. */
    striped?: boolean | TableStripes;
    /** The colour of the rows `striped` fills: a palette, a palette's shade or any CSS colour. */
    stripedColor?: OsechiColor;
    /** Fills the row of the body that the pointer is over. */
    highlightOnHover?: boolean;
    /** The colour of the row `highlightOnHover` fills: a palette, a palette's shade or any CSS colour. */
    highlightOnHoverColor?: OsechiColor;
    /** The content of the table, for one without `children`: the cells of the header and of the footer, the rows of the body and the caption. */
    data?: TableData;
    /** Keeps the header in view while the page, or the area the table is in, scrolls past the table. */
    stickyHeader?: boolean;
    /** The distance from the top at which `stickyHeader` holds the header, for a page with a bar there: a number of pixels or any CSS length. */
    stickyHeaderOffset?: VariableProp<typeof tableVariables, "table-sticky-header-offset">;
    /** Gives every digit the same width, so that the numbers of a column line up. */
    tabularNums?: boolean;
  },
  TablePart
>;

const defaults = defaultsOf<TableProps>(tableVariables)({
  captionSide: "bottom",
  withRowBorders: true,
});

function colorWith(setting: unknown, color: OsechiColor | undefined): OsechiColor | undefined {
  if (!setting) return undefined;
  return color;
}

export function Table(rawProps: TableProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const { root } = createParts(tableVariables, styles, props, {
    keep: [
      "children",
      "data",
      "highlightOnHover",
      "highlightOnHoverColor",
      "stickyHeader",
      "stickyHeaderOffset",
      "striped",
      "stripedColor",
      "tabularNums",
      "variant",
      "withColumnBorders",
      "withRowBorders",
      "withTableBorder",
    ],
    variables: {
      "table-border-color": "borderColor",
      "table-caption-side": "captionSide",
      "table-highlight-on-hover-color": ({ highlightOnHover, highlightOnHoverColor }) =>
        colorWith(highlightOnHover, highlightOnHoverColor),
      "table-horizontal-spacing": "horizontalSpacing",
      "table-layout": "layout",
      "table-sticky-header-offset": ({ stickyHeader, stickyHeaderOffset }) =>
        stickyHeader ? stickyHeaderOffset : undefined,
      "table-striped-color": ({ striped, stripedColor }) => colorWith(striped, stripedColor),
      "table-vertical-spacing": "verticalSpacing",
    },
    mod: () => ({
      tabularNums: props.tabularNums,
      variant: props.variant,
      withTableBorder: props.withTableBorder,
    }),
  });
  return (
    <table {...root}>
      <TableContext
        value={{
          captionSide: () => props.captionSide,
          highlightOnHover: () => props.highlightOnHover,
          stickyHeader: () => props.stickyHeader,
          striped: () => (props.striped === true ? "odd" : props.striped || undefined),
          withColumnBorders: () => props.withColumnBorders,
          withRowBorders: () => props.withRowBorders,
          carried: carrierOf("Table", props, theme, { passesUnstyled: true }),
        }}
      >
        <TableContent data={props.data}>{props.children}</TableContent>
      </TableContext>
    </table>
  );
}

Table.Thead = TableThead;
Table.Tbody = TableTbody;
Table.Tfoot = TableTfoot;
Table.Tr = TableTr;
Table.Th = TableTh;
Table.Td = TableTd;
Table.Caption = TableCaption;
Table.ScrollContainer = TableScrollContainer;
Table.DataRenderer = TableDataRenderer;

Table.classes = {
  root: stableClass("Table", "root"),
  thead: stableClass("Table", "thead"),
  tbody: stableClass("Table", "tbody"),
  tfoot: stableClass("Table", "tfoot"),
  tr: stableClass("Table", "tr"),
  th: stableClass("Table", "th"),
  td: stableClass("Table", "td"),
  caption: stableClass("Table", "caption"),
};
Table.extend = extend<TableProps>;
Table.withProps = withProps(Table);
