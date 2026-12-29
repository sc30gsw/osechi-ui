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
    alignItems: "var(--data-list-item-align)",
    borderTopColor: tokens["--osechi-color-separator"],
    borderTopStyle: "solid",
    borderTopWidth: { default: 0, ":not(:first-of-type)": "var(--data-list-divider)" },
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "var(--data-list-item-direction)",
    gap: "var(--data-list-item-gap)",
    marginTop: {
      default: null,
      ":not(:first-of-type)": "var(--data-list-divider-space, var(--data-list-gap))",
    },
    paddingTop: {
      default: null,
      ":not(:first-of-type)": "var(--data-list-divider-space, var(--data-list-gap))",
    },
  },
});

export type DataListItemProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<DataListItemProps>("DataListItem")({});

export function DataListItem(rawProps: DataListItemProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("DataListItem", styles, props, {
    carried: useDataList("DataList.Item")({ root: "item" }),
  });
  return <div {...root} />;
}

DataListItem.classes = { root: stableClass("DataListItem", "root") };
DataListItem.extend = extend<DataListItemProps>;
DataListItem.withProps = withProps(DataListItem);
