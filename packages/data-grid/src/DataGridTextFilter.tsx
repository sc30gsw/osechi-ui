import { TextInput, type TextInputProps } from "@osechi/core";
import {
  callHandler,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  stableClassesLike,
  withDefaults,
  withProps,
  withSharedLook,
} from "@osechi/core/authoring";
import * as stylex from "@stylexjs/stylex";
import { createMemo } from "solid-js";
import { stringOperators } from "#/src/constants.ts";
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
import { filterOptionsLook, FilterOptions } from "#/src/internal-filter-options.tsx";
import { withCounts } from "#/src/internal-labels.ts";
import { createOperatorChoice } from "#/src/internal-operator-choice.ts";
import type { FilterOperator } from "#/src/types.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridTextFilter: DataGridTextFilterProps;
  }
}

const own = stylex.create({
  root: {},
  filterOptions: {},
  filterOption: {},
  filterOptionLabel: {},
  filterOptionCount: {},
});
const styles = withSharedLook(filterOptionsLook, own);

export type DataGridTextFilterProps = ElementProps<
  "div",
  typeof styles,
  FilterChipLook & {
    /** The ways to compare that the user can choose: `stringOperators` unless given. The `filterFn` of the column has to know them. */
    operators?: readonly FilterOperator[];
    /** The `value` of the operator to start with: the first one unless given. */
    defaultOperator?: string;
    /** The text of the empty field and its name, `labels.filterValuePlaceholder` unless given. */
    placeholder?: string;
    /** The props of the TextInput that holds the value. */
    textInputProps?: Omit<TextInputProps, "value" | "defaultValue" | "placeholder">;
  },
  FilterChipPart
>;

const defaults = defaultsOf<DataGridTextFilterProps>("DataGridTextFilter")({});

/** A chip that filters a column of texts, in the toolbar of a `DataGrid`. The column needs `filterFn: textFilterFn`. */
export function DataGridTextFilter(rawProps: DataGridTextFilterProps) {
  const props = withDefaults(defaults, rawProps);
  const grid = useDataGrid("DataGrid.TextFilter");
  const operators = () => props.operators ?? stringOperators;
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
  const { root, part } = createParts("DataGridTextFilter", styles, props, {
    keep: [...filterChipLookKeys, "defaultOperator", "operators", "placeholder", "textInputProps"],
    wraps: Object.keys(DataGridFilterChip.classes),
  });
  const options = createMemo(() =>
    operators().map((operator) => ({
      value: operator.value,
      label: () => operatorLabelOf(operator),
    })),
  );
  const placeholder = () => props.placeholder ?? grid.label("filterValuePlaceholder");
  const text = () => (isBlank(choice.value) ? "" : String(choice.value));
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
      {onceOpen(() => (
        <>
          <TextInput
            aria-label={props.textInputProps?.label === undefined ? placeholder() : undefined}
            data-autofocus=""
            disabled={choice.typedOperator === undefined}
            size={grid.size}
            unstyled={props.unstyled}
            {...props.textInputProps}
            placeholder={placeholder()}
            value={text()}
            onInput={(event) => {
              callHandler(props.textInputProps?.onInput, event);
              choice.setValue(event.currentTarget.value);
            }}
          />
          <FilterOptions
            chosen={choice.operator === undefined ? [] : [choice.operator.value]}
            label={grid.label("filterOperator")}
            multiple={false}
            options={options()}
            part={part}
            unstyled={props.unstyled}
            onChoose={choice.setOperator}
          />
        </>
      ))}
    </DataGridFilterChip>
  );
}

DataGridTextFilter.classes = {
  ...stableClassesLike("DataGridTextFilter", DataGridFilterChip.classes),
  filterOption: stableClass("DataGridTextFilter", "filterOption"),
  filterOptionCount: stableClass("DataGridTextFilter", "filterOptionCount"),
  filterOptionLabel: stableClass("DataGridTextFilter", "filterOptionLabel"),
  filterOptions: stableClass("DataGridTextFilter", "filterOptions"),
};
DataGridTextFilter.extend = extend<DataGridTextFilterProps>;
DataGridTextFilter.withProps = withProps(DataGridTextFilter);
