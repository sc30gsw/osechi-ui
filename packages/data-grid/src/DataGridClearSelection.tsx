import {
  callHandler,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  rendersSomething,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { children, Show } from "solid-js";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";
import { textButtonLook } from "#/src/internal-text-button.tsx";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridClearSelection: DataGridClearSelectionProps;
  }
}

const styles = { root: textButtonLook.root };

export type DataGridClearSelectionProps = ElementProps<"button", typeof styles>;

const defaults = defaultsOf<DataGridClearSelectionProps>("DataGridClearSelection")({});

/** A button that selects no row any more, in a `DataGrid`. It shows while rows are selected. */
export function DataGridClearSelection(rawProps: DataGridClearSelectionProps) {
  const props = withDefaults(defaults, rawProps);
  const grid = useDataGrid("DataGrid.ClearSelection");
  const { root } = createParts("DataGridClearSelection", styles, props, {
    keep: ["children", "onClick"],
    own: { type: "button" },
    carried: grid.carried({ root: "clearSelection" }),
  });
  const given = children(() => props.children);
  return (
    <Show when={grid.selectedCount > 0}>
      <button
        {...root}
        onClick={(event) => {
          callHandler(props.onClick, event);
          grid.clearSelection();
        }}
      >
        <Show when={rendersSomething(given())} fallback={grid.label("selectionBarClear")}>
          {given()}
        </Show>
      </button>
    </Show>
  );
}

DataGridClearSelection.classes = { root: stableClass("DataGridClearSelection", "root") };
DataGridClearSelection.extend = extend<DataGridClearSelectionProps>;
DataGridClearSelection.withProps = withProps(DataGridClearSelection);
