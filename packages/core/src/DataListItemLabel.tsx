import * as stylex from "@stylexjs/stylex";
import { useDataList } from "#/src/data-list-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    color: tokens["--osechi-color-muted"],
    flex: "none",
    margin: 0,
    minWidth: 0,
    overflowWrap: "anywhere",
    width: "var(--data-list-label-column, var(--data-list-label-width))",
  },
});

export type DataListItemLabelProps = ElementProps<"dt", typeof styles>;

const defaults = defaultsOf<DataListItemLabelProps>("DataListItemLabel")({});

export function DataListItemLabel(rawProps: DataListItemLabelProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("DataListItemLabel", styles, props, {
    carried: useDataList("DataList.ItemLabel")({ root: "itemLabel" }),
  });
  return <dt {...root} />;
}

DataListItemLabel.classes = { root: stableClass("DataListItemLabel", "root") };
DataListItemLabel.extend = extend<DataListItemLabelProps>;
DataListItemLabel.withProps = withProps(DataListItemLabel);
