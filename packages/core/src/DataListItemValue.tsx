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

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    flex: "var(--data-list-value-flex)",
    margin: 0,
    minWidth: 0,
    overflowWrap: "anywhere",
  },
});

export type DataListItemValueProps = ElementProps<"dd", typeof styles>;

const defaults = defaultsOf<DataListItemValueProps>("DataListItemValue")({});

export function DataListItemValue(rawProps: DataListItemValueProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("DataListItemValue", styles, props, {
    carried: useDataList("DataList.ItemValue")({ root: "itemValue" }),
  });
  return <dd {...root} />;
}

DataListItemValue.classes = { root: stableClass("DataListItemValue", "root") };
DataListItemValue.extend = extend<DataListItemValueProps>;
DataListItemValue.withProps = withProps(DataListItemValue);
