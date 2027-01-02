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
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { children, Show } from "solid-js";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridClearSelection: DataGridClearSelectionProps;
  }
}

const canHover = "@media (hover: hover)";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      ":active": tokens["--osechi-color-fill"],
      ":hover": { default: null, [canHover]: tokens["--osechi-color-fill"] },
    },
    borderRadius: tokens["--osechi-radius-lg"],
    borderWidth: 0,
    color: tokens["--osechi-color-text"],
    cursor: tokens["--osechi-cursor-type"],
    display: "inline-flex",
    flexShrink: 0,
    font: "inherit",
    fontSize: "var(--data-grid-toolbar-font-size)",
    height: "var(--data-grid-toolbar-control-height)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    paddingBlock: 0,
    paddingInline: "0.375rem",
    textDecorationLine: "underline",
    textUnderlineOffset: "0.125rem",
    touchAction: "manipulation",
    whiteSpace: "nowrap",
  },
});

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
