import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import * as stylex from "@stylexjs/stylex";
import { createMemo, Show } from "solid-js";
import { DataGridGlobalFilter } from "#/src/DataGridGlobalFilter.tsx";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";
import { InSlot } from "#/src/internal-slots.tsx";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridToolbar: DataGridToolbarProps;
  }
}

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: "var(--data-grid-toolbar-display, flex)",
    flexWrap: "wrap",
    fontSize: "var(--data-grid-toolbar-font-size)",
    gap: "0.375rem",
    minHeight: "var(--data-grid-toolbar-control-height)",
    paddingBlock: "0.375rem",
    paddingInline: "0.25rem",
  },
});

export type DataGridToolbarProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<DataGridToolbarProps>("DataGridToolbar")({});

/**
 * A row of controls above the header, in a `DataGrid`. With no children it holds the search, when the
 * grid has one.
 */
export function DataGridToolbar(rawProps: DataGridToolbarProps) {
  const props = withDefaults(defaults, rawProps);
  const grid = useDataGrid("DataGrid.Toolbar");
  const { root } = createParts("DataGridToolbar", styles, props, {
    keep: ["children"],
    carried: grid.carried({ root: "toolbar" }),
  });
  const given = createMemo(() => props.children);
  const isEmpty = () => {
    const held = given();
    return held === undefined || held === null;
  };
  return (
    <InSlot slot={{ holds: "toolbar" }}>
      <div {...root}>
        <Show
          when={!isEmpty()}
          fallback={
            <Show when={grid.searches}>
              <DataGridGlobalFilter />
            </Show>
          }
        >
          {given()}
        </Show>
      </div>
    </InSlot>
  );
}

DataGridToolbar.classes = { root: stableClass("DataGridToolbar", "root") };
DataGridToolbar.extend = extend<DataGridToolbarProps>;
DataGridToolbar.withProps = withProps(DataGridToolbar);
