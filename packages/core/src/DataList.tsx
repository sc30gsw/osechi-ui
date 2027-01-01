import * as stylex from "@stylexjs/stylex";
import { sizeMod } from "#/src/box-mod.ts";
import { DataListContext, type DataListPart } from "#/src/data-list-context.ts";
import { dataListVariables } from "#/src/DataList.variables.ts";
import { DataListItem } from "#/src/DataListItem.tsx";
import { DataListItemLabel } from "#/src/DataListItemLabel.tsx";
import { DataListItemValue } from "#/src/DataListItemValue.tsx";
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
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const vertical = '[data-orientation="vertical"]';
const withDivider = "[data-with-divider]";

const styles = stylex.create({
  root: {
    "--data-list-divider": { default: "0px", [withDivider]: "0.0625rem" },
    "--data-list-divider-space": { default: "0px", [withDivider]: "initial" },
    "--data-list-fz": tokens["--osechi-font-size-sm"],
    "--data-list-gap": tokens["--osechi-spacing-sm"],
    "--data-list-item-align": { default: "baseline", [vertical]: "stretch" },
    "--data-list-item-direction": { default: "row", [vertical]: "column" },
    "--data-list-item-gap": { default: tokens["--osechi-spacing-xs"], [vertical]: "0px" },
    "--data-list-label-column": { default: "initial", [vertical]: "auto" },
    "--data-list-label-width": "7.5rem",
    "--data-list-lh": tokens["--osechi-line-height-sm"],
    "--data-list-value-flex": { default: "1 1 0", [vertical]: "none" },
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--data-list-fz)",
    gap: { default: "var(--data-list-gap)", [withDivider]: 0 },
    lineHeight: "var(--data-list-lh)",
    margin: 0,
    padding: 0,
  },
});

export type DataListProps = ElementProps<
  "dl",
  typeof styles,
  {
    /** The font size and its line height: a key of both scales, a number of pixels or a CSS length, `sm` unless given. */
    size?: VariableProp<typeof dataListVariables, "data-list-fz">;
    /** The space between two items: a key of the `spacing` scale, a number of pixels or any CSS length, `sm` unless given. With `withDivider` it stands on both sides of the line. */
    gap?: VariableProp<typeof dataListVariables, "data-list-gap">;
    /** Puts each label beside its value, or above it. */
    orientation?: "horizontal" | "vertical";
    /** Draws a line between two items. */
    withDivider?: boolean;
    /** The width of the labels beside their values: a number of pixels or any CSS length, 120 pixels unless given. */
    labelWidth?: VariableProp<typeof dataListVariables, "data-list-label-width">;
  },
  DataListPart
>;

const defaults = defaultsOf<DataListProps>(dataListVariables)({ orientation: "horizontal" });

const rootVariables = rootVariablesOf(dataListVariables, defaults, {
  variables: {
    "data-list-fz": "size",
    "data-list-lh": (props) => props.size,
    "data-list-gap": "gap",
    "data-list-label-width": "labelWidth",
  },
});

export function DataList(rawProps: DataListProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const { root } = createParts(dataListVariables, styles, props, {
    keep: ["children", "orientation", "withDivider"],
    ...rootVariables,
    mod: () => [
      sizeMod(props.size),
      { orientation: props.orientation, withDivider: props.withDivider },
    ],
  });
  return (
    <dl {...root}>
      <DataListContext value={carrierOf("DataList", props, theme, { passesUnstyled: true })}>
        {props.children}
      </DataListContext>
    </dl>
  );
}

DataList.Item = DataListItem;
DataList.ItemLabel = DataListItemLabel;
DataList.ItemValue = DataListItemValue;
DataList.classes = {
  root: stableClass("DataList", "root"),
  item: stableClass("DataList", "item"),
  itemLabel: stableClass("DataList", "itemLabel"),
  itemValue: stableClass("DataList", "itemValue"),
};
DataList.varsResolver = varsResolverOf(dataListVariables, defaults, rootVariables);
DataList.extend = extend<DataListProps>;
DataList.withProps = withProps(DataList);
