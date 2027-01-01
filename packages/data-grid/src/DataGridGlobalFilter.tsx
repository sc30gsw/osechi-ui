import { TextInput, type TextInputProps } from "@osechi/core";
import {
  callHandler,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import * as stylex from "@stylexjs/stylex";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridGlobalFilter: DataGridGlobalFilterProps;
  }
}

const styles = stylex.create({
  root: {
    "--input-box-height": "var(--data-grid-toolbar-control-height)",
    "--input-text-size": "var(--data-grid-toolbar-font-size)",
    flexBasis: "15rem",
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
});

export type DataGridGlobalFilterProps = ElementProps<
  "div",
  typeof styles,
  {
    children?: never;
    /** The text of the empty field and its name, `labels.globalFilterPlaceholder` unless given. */
    placeholder?: string;
    /** The props of the TextInput, over the ones the grid gives it. */
    textInputProps?: Omit<TextInputProps, "value" | "defaultValue" | "placeholder">;
  }
>;

const defaults = defaultsOf<DataGridGlobalFilterProps>("DataGridGlobalFilter")({});

/** A field that searches every row, in a `DataGrid` with `withGlobalFilter`. */
export function DataGridGlobalFilter(rawProps: DataGridGlobalFilterProps) {
  const props = withDefaults(defaults, rawProps);
  const grid = useDataGrid("DataGrid.GlobalFilter");
  const { root } = createParts("DataGridGlobalFilter", styles, props, {
    keep: ["placeholder", "textInputProps"],
    carried: grid.carried({ root: "globalFilter" }),
  });
  const placeholder = () => props.placeholder ?? grid.label("globalFilterPlaceholder");
  const text = () => {
    const search = grid.globalFilter;
    return typeof search === "string" || typeof search === "number" ? String(search) : "";
  };
  return (
    <div {...root}>
      <TextInput
        aria-label={props.textInputProps?.label === undefined ? placeholder() : undefined}
        unstyled={props.unstyled}
        {...props.textInputProps}
        placeholder={placeholder()}
        value={text()}
        onInput={(event) => {
          callHandler(props.textInputProps?.onInput, event);
          grid.search(event.currentTarget.value);
        }}
      />
    </div>
  );
}

DataGridGlobalFilter.classes = { root: stableClass("DataGridGlobalFilter", "root") };
DataGridGlobalFilter.extend = extend<DataGridGlobalFilterProps>;
DataGridGlobalFilter.withProps = withProps(DataGridGlobalFilter);
