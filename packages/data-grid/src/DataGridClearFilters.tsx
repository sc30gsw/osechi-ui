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
import { children, flush, Show } from "solid-js";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";
import { textButtonLook } from "#/src/internal-text-button.tsx";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridClearFilters: DataGridClearFiltersProps;
  }
}

const styles = { root: textButtonLook.root };

export type DataGridClearFiltersProps = ElementProps<"button", typeof styles>;

function focusBesideAfter(button: HTMLButtonElement, act: () => void): void {
  const all = [
    ...(button.parentElement?.querySelectorAll<HTMLButtonElement>("button:enabled") ?? []),
  ];
  const at = all.indexOf(button);
  const nearest = [...all.slice(0, at).reverse(), ...all.slice(at + 1)];
  act();
  flush();
  if (!button.isConnected) nearest.find(({ isConnected }) => isConnected)?.focus();
}

const defaults = defaultsOf<DataGridClearFiltersProps>("DataGridClearFilters")({});

/** A button that takes the filters of every column away, in a `DataGrid`. It shows while a column is filtered. */
export function DataGridClearFilters(rawProps: DataGridClearFiltersProps) {
  const props = withDefaults(defaults, rawProps);
  const grid = useDataGrid("DataGrid.ClearFilters");
  const { root } = createParts("DataGridClearFilters", styles, props, {
    keep: ["children", "onClick"],
    own: { type: "button" },
    carried: grid.carried({ root: "clearFilters" }),
  });
  const given = children(() => props.children);
  return (
    <Show when={grid.filtersColumns}>
      <button
        {...root}
        onClick={(event) => {
          callHandler(props.onClick, event);
          focusBesideAfter(event.currentTarget, grid.clearColumnFilters);
        }}
      >
        <Show when={rendersSomething(given())} fallback={grid.label("clearFilters")}>
          {given()}
        </Show>
      </button>
    </Show>
  );
}

DataGridClearFilters.classes = { root: stableClass("DataGridClearFilters", "root") };
DataGridClearFilters.extend = extend<DataGridClearFiltersProps>;
DataGridClearFilters.withProps = withProps(DataGridClearFilters);
