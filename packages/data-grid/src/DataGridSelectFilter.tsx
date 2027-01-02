import { TextInput } from "@osechi/core";
import {
  callHandler,
  createHeldValue,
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
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { createMemo, createSignal, Show } from "solid-js";
import { createDataGridColumnFilter } from "#/src/create-data-grid-column-filter.ts";
import { DataGridFilterChip } from "#/src/DataGridFilterChip.tsx";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";
import {
  type FilterChipLook,
  filterChipLookKeys,
  type FilterChipPart,
  onceOpen,
  shownOr,
} from "#/src/internal-filter-chip.ts";
import { filterOptionsLook, FilterOptions } from "#/src/internal-filter-options.tsx";
import { isBlank, itemsThatMatch } from "#/src/internal-filtering.ts";
import { withCounts } from "#/src/internal-labels.ts";
import type { DataGridFacetedValue } from "#/src/types.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridSelectFilter: DataGridSelectFilterProps;
  }
}

const own = stylex.create({
  root: {},
  filterOptions: {},
  filterOption: {},
  filterOptionLabel: {},
  filterOptionCount: {},
  filterOptionsEmpty: {
    color: tokens["--osechi-color-muted"],
    paddingBlock: "0.3125rem",
    paddingInline: "0.5rem",
  },
});
const styles = withSharedLook(filterOptionsLook, own);

export type DataGridSelectFilterProps = ElementProps<
  "div",
  typeof styles,
  FilterChipLook & {
    /** The options: the values of the column unless given, which needs `withFaceting`. */
    data?: readonly (string | DataGridFacetedValue)[];
    /** Lets the user choose several options, unless `false`. The filter is then a list, and one text otherwise. */
    multiple?: boolean;
    /** Shows a field that searches the options. */
    searchable?: boolean;
    /** Shows the number of rows of each option, unless `false`. It needs `withFaceting`. */
    withCounts?: boolean;
    /** The most options that the chip names, 2 unless given. Over it the chip tells their number. */
    maxDisplayedValues?: number;
  },
  FilterChipPart
>;

const defaults = defaultsOf<DataGridSelectFilterProps>("DataGridSelectFilter")({
  maxDisplayedValues: 2,
  multiple: true,
  searchable: false,
  withCounts: true,
});

/** A chip that filters a column by the options the user chooses, in the toolbar of a `DataGrid`. The column needs `filterFn: selectFilterFn`. */
export function DataGridSelectFilter(rawProps: DataGridSelectFilterProps) {
  const props = withDefaults(defaults, rawProps);
  const grid = useDataGrid("DataGrid.SelectFilter");
  const filter = createDataGridColumnFilter(() => props.column);
  const { root, part } = createParts("DataGridSelectFilter", styles, props, {
    keep: [
      ...filterChipLookKeys,
      "data",
      "maxDisplayedValues",
      "multiple",
      "searchable",
      "withCounts",
    ],
    wraps: Object.keys(DataGridFilterChip.classes),
  });
  const [isOpen, setOpen] = createHeldValue<boolean>({
    value: () => props.popoverProps?.opened,
    defaultValue: () => props.popoverProps?.defaultOpened,
    finalValue: false,
    onChange: (opened) => props.popoverProps?.onChange?.(opened),
  });
  const chosen = createMemo(() =>
    [filter.value]
      .flat()
      .filter((value) => !isBlank(value))
      .map(String),
  );
  const listed = createMemo<{ readonly column: string; readonly values: readonly string[] }>(
    (before) => ({
      column: props.column,
      values:
        isOpen() && before?.column === props.column
          ? [...new Set([...before.values, ...chosen()])]
          : chosen(),
    }),
  );
  const items = createMemo(() => {
    const known = (props.data ?? filter.getFacetedUniqueValues()).map((item) =>
      typeof item === "string" ? { value: item, label: item } : item,
    );
    const values = new Set(known.map(({ value }) => value));
    return known.concat(
      listed()
        .values.filter((value) => !values.has(value))
        .map((value) => ({ value, label: value })),
    );
  });
  const shownValue = () => {
    if (chosen().length > props.maxDisplayedValues) {
      return withCounts(grid.label("filterSelectedCount"), { count: chosen().length });
    }
    return chosen()
      .map((value) => items().find((item) => item.value === value)?.label ?? value)
      .join(", ");
  };
  const choose = (value: string, pressed: boolean) => {
    if (props.multiple) {
      const left = chosen().filter((each) => each !== value);
      const next = left.length === chosen().length ? left.concat(value) : left;
      filter.setValue(next.length > 0 ? next : undefined);
      return;
    }
    filter.setValue(value);
    if (pressed) setOpen(false);
  };
  return (
    <DataGridFilterChip
      {...root}
      active={chosen().length > 0}
      clearButtonProps={{
        "aria-label": withCounts(grid.label("clearColumnFilter"), { column: filter.label }),
        ...props.clearButtonProps,
      }}
      controlProps={{
        ...props.controlProps,
        onClick: (event) => {
          callHandler(props.controlProps?.onClick, event);
          if (!props.popoverProps?.disabled) setOpen(!isOpen());
        },
      }}
      disabled={props.disabled}
      label={shownOr(props.label, filter.label)}
      leftSection={props.leftSection}
      popoverProps={{
        ...props.popoverProps,
        opened: isOpen(),
        onChange: setOpen,
      }}
      value={shownValue()}
      onClear={filter.clear}
    >
      {onceOpen(() => {
        const [search, setSearch] = createSignal("");
        const counts = createMemo(() =>
          props.withCounts ? grid.facetCountsOf(props.column) : undefined,
        );
        const options = createMemo(() => {
          return itemsThatMatch(items(), search()).map(({ label, value }) => ({
            value,
            label: () => label,
            count: counts()?.get(value) ?? (props.withCounts ? 0 : undefined),
          }));
        });
        return (
          <>
            <Show when={props.searchable}>
              <TextInput
                aria-label={grid.label("filterSearchPlaceholder")}
                data-autofocus=""
                placeholder={grid.label("filterSearchPlaceholder")}
                size={grid.size}
                unstyled={props.unstyled}
                value={search()}
                onInput={(event) => setSearch(event.currentTarget.value)}
              />
            </Show>
            <Show
              when={options().length > 0}
              fallback={
                <div {...part("filterOptionsEmpty")} role="status">
                  {grid.label("filterNothingFound")}
                </div>
              }
            >
              <FilterOptions
                chosen={chosen()}
                label={filter.label}
                multiple={props.multiple}
                options={options()}
                part={part}
                unstyled={props.unstyled}
                onChoose={choose}
              />
            </Show>
          </>
        );
      })}
    </DataGridFilterChip>
  );
}

DataGridSelectFilter.classes = {
  ...stableClassesLike("DataGridSelectFilter", DataGridFilterChip.classes),
  filterOption: stableClass("DataGridSelectFilter", "filterOption"),
  filterOptionCount: stableClass("DataGridSelectFilter", "filterOptionCount"),
  filterOptionLabel: stableClass("DataGridSelectFilter", "filterOptionLabel"),
  filterOptions: stableClass("DataGridSelectFilter", "filterOptions"),
  filterOptionsEmpty: stableClass("DataGridSelectFilter", "filterOptionsEmpty"),
};
DataGridSelectFilter.extend = extend<DataGridSelectFilterProps>;
DataGridSelectFilter.withProps = withProps(DataGridSelectFilter);
