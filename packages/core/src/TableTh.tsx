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
import { tableLines } from "#/src/table-lines.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const inTheHeadOrFoot = ":is(thead > tr > *, tfoot > tr > *)";

const own = stylex.create({
  root: {
    backgroundColor: "var(--table-heading-background)",
    color: { default: "inherit", [inTheHeadOrFoot]: tokens["--osechi-color-muted"] },
    fontSize: { default: "inherit", [inTheHeadOrFoot]: tokens["--osechi-font-size-xs"] },
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: { default: "inherit", [inTheHeadOrFoot]: tokens["--osechi-line-height-xs"] },
    textAlign: "start",
    "::after": {
      backgroundColor: "var(--table-border-color)",
      content: { default: null, [`:is(${tableLines.betweenHeadings})`]: '""' },
      height: "1rem",
      insetInlineStart: "-0.0625rem",
      pointerEvents: "none",
      position: "absolute",
      top: "50%",
      transform: "translateY(-50%)",
      width: "0.0625rem",
    },
  },
});

const styles = withSharedLook(tableCellLook, own);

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
