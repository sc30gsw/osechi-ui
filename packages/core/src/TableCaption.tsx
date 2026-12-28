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
    boxSizing: "border-box",
    color: tokens["--osechi-color-muted"],
    marginBottom: { default: null, '[data-side="top"]': tokens["--osechi-spacing-xs"] },
    marginTop: { default: null, '[data-side="bottom"]': tokens["--osechi-spacing-xs"] },
  },
});

export type TableCaptionProps = ElementProps<"caption", typeof styles>;

const defaults = defaultsOf<TableCaptionProps>("TableCaption")({});

export function TableCaption(rawProps: TableCaptionProps) {
  const props = withDefaults(defaults, rawProps);
  const table = useTable("Table.Caption");
  const { root } = createParts("TableCaption", styles, props, {
    mod: () => ({ side: table.captionSide() }),
    carried: table.carried({ root: "caption" }),
  });
  return <caption {...root} />;
}

TableCaption.classes = { root: stableClass("TableCaption", "root") };
TableCaption.extend = extend<TableCaptionProps>;
TableCaption.withProps = withProps(TableCaption);
