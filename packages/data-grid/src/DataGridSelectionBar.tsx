import { CloseButton, type CloseButtonProps } from "@osechi/core";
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
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Show } from "solid-js";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";
import { withCounts } from "#/src/internal-labels.ts";
import { type FloatingBar, InSlot } from "#/src/internal-slots.tsx";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGridSelectionBar: DataGridSelectionBarProps;
  }
}

const floats = "[data-floating]";
const underTheGrid = '[data-floating="grid"]';
const docked = '[data-floating="viewport"]';
const forcedColors = "@media (forced-colors: active)";

const styles = stylex.create({
  root: {
    alignItems: "center",
    backgroundColor: {
      default: tokens["--osechi-color-surface-secondary"],
      [floats]: tokens["--osechi-color-overlay"],
    },
    borderRadius: { default: null, [floats]: tokens["--osechi-radius-2xl"] },
    bottom: {
      default: null,
      [docked]: "max(0.5rem, env(safe-area-inset-bottom, 0px))",
    },
    boxShadow: { default: null, [floats]: tokens["--osechi-shadow-md"] },
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    display: "flex",
    flexWrap: "wrap",
    fontSize: "var(--data-grid-toolbar-font-size)",
    gap: { default: "0.375rem", [floats]: "0.5rem" },
    insetInline: { default: null, [docked]: 0 },
    marginInline: { default: null, [floats]: "auto" },
    marginTop: { default: null, [floats]: "0.5rem" },
    maxWidth: { default: null, [underTheGrid]: "100%", [docked]: "calc(100% - 1rem)" },
    minHeight: "var(--data-grid-toolbar-control-height)",
    outline: {
      default: null,
      [floats]: { default: null, [forcedColors]: "0.0625rem solid CanvasText" },
    },
    paddingBlock: { default: "0.375rem", [floats]: "0.5rem" },
    paddingInlineEnd: { default: "0.25rem", [floats]: "0.5rem" },
    paddingInlineStart: { default: "0.5rem", [floats]: "0.875rem" },
    position: { default: null, [docked]: "fixed" },
    width: { default: null, [floats]: "fit-content" },
    zIndex: { default: null, [docked]: 100 },
  },
  selectionBarCount: {
    fontVariantNumeric: "tabular-nums",
    fontWeight: tokens["--osechi-font-weight-medium"],
  },
  selectionBarClose: { marginInlineStart: "auto" },
});

export type DataGridSelectionBarProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Shows a button that selects no row any more, on unless `false`. */
    withCloseButton?: boolean;
    /** The props of the CloseButton. */
    closeButtonProps?: CloseButtonProps;
    /** Shows the bar as a card of its own and leaves the toolbar where it is. */
    floating?: boolean;
    /** Where a floating bar stands: under the grid, or at the bottom of the window. */
    floatingPosition?: FloatingBar;
  }
>;

const defaults = defaultsOf<DataGridSelectionBarProps>("DataGridSelectionBar")({
  withCloseButton: true,
  floatingPosition: "grid",
});

/**
 * The number of selected rows and what to do with them, in a `DataGrid`. It shows while rows are
 * selected, in the place of the toolbar.
 */
export function DataGridSelectionBar(rawProps: DataGridSelectionBarProps) {
  const props = withDefaults(defaults, rawProps);
  const grid = useDataGrid("DataGrid.SelectionBar");
  const floating = () => (props.floating ? props.floatingPosition : undefined);
  const { root, part } = createParts("DataGridSelectionBar", styles, props, {
    keep: ["children", "closeButtonProps", "floating", "floatingPosition", "withCloseButton"],
    drawnByComponents: ["selectionBarClose"],
    mod: () => ({ floating: floating() }),
    carried: grid.carried({
      root: "selectionBar",
      selectionBarCount: "selectionBarCount",
      selectionBarClose: "selectionBarClose",
    }),
  });
  return (
    <InSlot
      slot={{
        holds: "selectionBar",
        docks: floating() === "viewport" && !props.unstyled,
        floating: floating(),
      }}
    >
      <Show when={grid.selectedCount > 0}>
        <div {...root}>
          <span {...part("selectionBarCount")}>
            {withCounts(grid.label("selectionBarSelected"), { count: grid.selectedCount })}
          </span>
          {props.children}
          <Show when={props.withCloseButton}>
            <CloseButton
              aria-label={grid.label("selectionBarClear")}
              size="var(--data-grid-toolbar-control-height)"
              unstyled={props.unstyled}
              {...part("selectionBarClose", () => props.closeButtonProps)}
              onClick={(event) => {
                callHandler(props.closeButtonProps?.onClick, event);
                grid.clearSelection();
              }}
            />
          </Show>
        </div>
      </Show>
    </InSlot>
  );
}

DataGridSelectionBar.classes = {
  root: stableClass("DataGridSelectionBar", "root"),
  selectionBarCount: stableClass("DataGridSelectionBar", "selectionBarCount"),
  selectionBarClose: stableClass("DataGridSelectionBar", "selectionBarClose"),
};
DataGridSelectionBar.extend = extend<DataGridSelectionBarProps>;
DataGridSelectionBar.withProps = withProps(DataGridSelectionBar);
