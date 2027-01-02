import { NumberInput, type NumberInputProps, SegmentedControl } from "@osechi/core";
import {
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
import { numberOperators } from "#/src/constants.ts";
import { DataGridFilterChip } from "#/src/DataGridFilterChip.tsx";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";
import {
  type FilterChipLook,
  filterChipLookKeys,
  type FilterChipPart,
  onceOpen,
  shownOr,
} from "#/src/internal-filter-chip.ts";
import { operatorLabelOf } from "#/src/internal-filter-icons.tsx";
import { isBlank } from "#/src/internal-filtering.ts";
import { withCounts } from "#/src/internal-labels.ts";
import { createOperatorChoice } from "#/src/internal-operator-choice.ts";
import { createTypedNumber } from "#/src/internal-typed-number.ts";
import type { FilterOperator } from "#/src/types.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridNumberFilter: DataGridNumberFilterProps;
  }
}

const styles = stylex.create({ root: {} });

export type DataGridNumberFilterProps = ElementProps<
  "div",
  typeof styles,
  FilterChipLook & {
    /** The ways to compare that the user can choose: `numberOperators` unless given. The `filterFn` of the column has to know them. */
    operators?: readonly FilterOperator[];
    /** The `value` of the operator to start with: the first one unless given. */
    defaultOperator?: string;
    /** Writes the number on the chip, for example with its unit. The field keeps the number alone. */
    formatValue?: (value: number) => string;
    /** The text of the empty field: the least and the greatest number of the column when the grid has `withFaceting`, and else `labels.filterValuePlaceholder`. */
    placeholder?: string;
    /** The props of the NumberInput that holds the value. */
    numberInputProps?: Omit<NumberInputProps<number>, "value" | "defaultValue" | "placeholder">;
  },
  FilterChipPart
>;

const defaults = defaultsOf<DataGridNumberFilterProps>("DataGridNumberFilter")({});

/** A chip that filters a column of numbers, in the toolbar of a `DataGrid`. The column needs `filterFn: numberFilterFn`. */
export function DataGridNumberFilter(rawProps: DataGridNumberFilterProps) {
  const props = withDefaults(defaults, rawProps);
  const grid = useDataGrid("DataGrid.NumberFilter");
  const operators = () => props.operators ?? numberOperators;
  const choice = createOperatorChoice({
    get column() {
      return props.column;
    },
    get defaultOperator() {
      return props.defaultOperator;
    },
    get operators() {
      return operators();
    },
  });
  const { root } = createParts("DataGridNumberFilter", styles, props, {
    keep: [
      ...filterChipLookKeys,
      "defaultOperator",
      "formatValue",
      "numberInputProps",
      "operators",
      "placeholder",
    ],
    wraps: Object.keys(DataGridFilterChip.classes),
  });
  const range = () => choice.filter.getFacetedMinMaxValues()?.join(" – ");
  const placeholder = () => props.placeholder ?? range() ?? grid.label("filterValuePlaceholder");
  const text = () => {
    const held = choice.value;
    if (typeof held === "number" && props.formatValue) return props.formatValue(held);
    return isBlank(held) ? "" : String(held);
  };
  return (
    <DataGridFilterChip
      {...root}
      active={choice.active}
      clearButtonProps={{
        "aria-label": withCounts(grid.label("clearColumnFilter"), { column: choice.filter.label }),
        ...props.clearButtonProps,
      }}
      controlProps={props.controlProps}
      disabled={props.disabled}
      label={shownOr(props.label, choice.filter.label)}
      leftSection={props.leftSection}
      operator={choice.typedOperator && operatorLabelOf(choice.typedOperator)}
      popoverProps={props.popoverProps}
      value={choice.typedOperator ? text() : choice.operator?.label}
      onClear={choice.filter.clear}
    >
      {onceOpen(() => {
        const field = createTypedNumber(choice);
        const segments = createMemo(() =>
          operators().map((operator) => ({
            value: operator.value,
            label: operatorLabelOf(operator),
          })),
        );
        return (
          <>
            <NumberInput<number>
              aria-label={
                props.numberInputProps?.label === undefined
                  ? grid.label("filterValuePlaceholder")
                  : undefined
              }
              data-autofocus=""
              disabled={choice.typedOperator === undefined}
              size={grid.size}
              unstyled={props.unstyled}
              {...props.numberInputProps}
              placeholder={placeholder()}
              value={field.value}
              onChange={(value) => {
                props.numberInputProps?.onChange?.(value);
                field.edit(value);
              }}
            />
            <SegmentedControl
              aria-label={grid.label("filterOperator")}
              data={segments()}
              fullWidth
              size={grid.size}
              unstyled={props.unstyled}
              value={choice.operator?.value ?? ""}
              onChange={choice.setOperator}
            />
          </>
        );
      })}
    </DataGridFilterChip>
  );
}

DataGridNumberFilter.classes = stableClassesLike(
  "DataGridNumberFilter",
  DataGridFilterChip.classes,
);
DataGridNumberFilter.extend = extend<DataGridNumberFilterProps>;
DataGridNumberFilter.withProps = withProps(DataGridNumberFilter);
