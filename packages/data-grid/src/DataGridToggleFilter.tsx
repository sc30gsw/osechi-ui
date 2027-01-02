import { CheckIcon } from "@osechi/core";
import {
  callHandler,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClassesLike,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import * as stylex from "@stylexjs/stylex";
import { createMemo } from "solid-js";
import { createDataGridColumnFilter } from "#/src/create-data-grid-column-filter.ts";
import { DataGridFilterChip } from "#/src/DataGridFilterChip.tsx";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";
import { type FilterChipLook, type FilterChipPart, shownOr } from "#/src/internal-filter-chip.ts";
import { isAlike } from "#/src/internal-filtering.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridToggleFilter: DataGridToggleFilterProps;
  }
}

const styles = stylex.create({ root: {} });

export type DataGridToggleFilterProps = ElementProps<
  "div",
  typeof styles,
  Omit<FilterChipLook, "clearButtonProps" | "popoverProps"> & {
    /** What the column is filtered by while the chip is pressed, `true` unless given. */
    value?: bigint | boolean | number | object | string;
  },
  FilterChipPart
>;

const defaults = defaultsOf<DataGridToggleFilterProps>("DataGridToggleFilter")({ value: true });

/** A chip that filters a column by one value while it is pressed, in the toolbar of a `DataGrid`. */
export function DataGridToggleFilter(rawProps: DataGridToggleFilterProps) {
  const props = withDefaults(defaults, rawProps);
  useDataGrid("DataGrid.ToggleFilter");
  const filter = createDataGridColumnFilter(() => props.column);
  const { root } = createParts("DataGridToggleFilter", styles, props, {
    keep: ["column", "controlProps", "disabled", "label", "leftSection", "value"],
    wraps: Object.keys(DataGridFilterChip.classes),
  });
  const isPressed = () => filter.active && isAlike(filter.value, props.value);
  const label = createMemo(() => shownOr(props.label, filter.label));
  const leftSection = createMemo(() => {
    const given = props.leftSection;
    return given === undefined && isPressed() ? <CheckIcon size="0.8em" /> : given;
  });
  return (
    <DataGridFilterChip
      {...root}
      active={isPressed()}
      controlProps={{
        "aria-pressed": isPressed() ? "true" : "false",
        ...props.controlProps,
        onClick: (event) => {
          callHandler(props.controlProps?.onClick, event);
          filter.setValue(isPressed() ? undefined : props.value);
        },
      }}
      disabled={props.disabled}
      label={isPressed() ? undefined : label()}
      leftSection={leftSection()}
      value={isPressed() ? label() : undefined}
    />
  );
}

DataGridToggleFilter.classes = stableClassesLike(
  "DataGridToggleFilter",
  DataGridFilterChip.classes,
);
DataGridToggleFilter.extend = extend<DataGridToggleFilterProps>;
DataGridToggleFilter.withProps = withProps(DataGridToggleFilter);
