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
