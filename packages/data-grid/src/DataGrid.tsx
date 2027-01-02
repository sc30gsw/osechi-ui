import type { OsechiColor, ScrollAreaProps } from "@osechi/core";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  rendersSomething,
  sizeMod,
  stableClass,
  useTheme,
  type VariableProp,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { children, createMemo, For, merge, Show } from "solid-js";
import { autosizeColumns } from "#/src/autosize-columns.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import { dataGridVariables } from "#/src/DataGrid.variables.ts";
import { DataGridClearSelection } from "#/src/DataGridClearSelection.tsx";
import { DataGridGlobalFilter } from "#/src/DataGridGlobalFilter.tsx";
import { DataGridClearFilters } from "#/src/DataGridClearFilters.tsx";
import { DataGridFilterChip } from "#/src/DataGridFilterChip.tsx";
import { DataGridNumberFilter } from "#/src/DataGridNumberFilter.tsx";
import { DataGridSelectFilter } from "#/src/DataGridSelectFilter.tsx";
import { DataGridTextFilter } from "#/src/DataGridTextFilter.tsx";
import { DataGridToggleFilter } from "#/src/DataGridToggleFilter.tsx";
import { DataGridFooter } from "#/src/DataGridFooter.tsx";
import { DataGridRowCount } from "#/src/DataGridRowCount.tsx";
import { DataGridSelectionBar } from "#/src/DataGridSelectionBar.tsx";
import { DataGridToolbar } from "#/src/DataGridToolbar.tsx";
import { createColumnResize, resizableLeaves } from "#/src/internal-column-resize.ts";
import { createGridAttributes, type GridFeatureProps } from "#/src/internal-attributes.ts";
import { CellContent } from "#/src/internal-content.tsx";
import type { DataGridSubPart } from "#/src/internal-data-grid-context.ts";
import { createGridControls } from "#/src/internal-grid-controls.ts";
import { FloatingPiece, GridPieces, InTheGrid } from "#/src/internal-grid-frame.tsx";
import { labelOf, type WrittenLabel } from "#/src/internal-labels.ts";
import { headerAttributes, headerKey } from "#/src/internal-header.ts";
import { HeaderFiller, HeaderCell, type SortIcons } from "#/src/internal-header-cell.tsx";
import { GridColumns } from "#/src/internal-grid-columns.tsx";
import { GridScroller } from "#/src/internal-grid-scroller.tsx";
import { isFiltered } from "#/src/internal-filtering.ts";
import { createKeptFocus } from "#/src/internal-kept-focus.ts";
import { MadeOnce } from "#/src/internal-made-once.tsx";
import { createRowOrder } from "#/src/internal-row-order.ts";
import { ResizeHandle } from "#/src/internal-resize-handle.tsx";
import type { RowData } from "#/src/internal-table-core.ts";
import { UtilityCell, UtilityHeader, type UtilityLook } from "#/src/internal-utility-cell.tsx";
import { utilityOf, widthOfAll } from "#/src/internal-utility-columns.ts";
import type {
  DataGridColumnDef,
  DataGridEmptyStatePayload,
  DataGridHeader,
  DataGridLabels,
  DataGridSize,
  DataGridStore,
} from "#/src/types.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    DataGrid: DataGridProps;
  }
}

const withNothingToOverhang = ":is(:last-child, :has(+ :is([data-resize-buffer], [data-utility])))";
const canHover = "@media (hover: hover)";
const forcedColors = "@media (forced-colors: active)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const touch = "@media (pointer: coarse)";
const striped = "[data-striped]:not([data-selected])";
const hovered = "[data-hover]:not([data-selected]):hover";
const pressed = ":is([data-hover], [data-takes-press]):not([data-selected]):active";
const bodyRadius = "max(0px, var(--data-grid-radius) - 0.25rem)";
const ringRadius = tokens["--osechi-radius-lg"];
const trayRadius = `min(2rem, calc(${tokens["--osechi-radius-lg"]} * 2.5))`;

const ringAtTheTop = {
  default: null,
  ":focus-visible": { default: ringRadius, ":first-child": bodyRadius },
} as const;

const ringAtTheBottom = {
  default: null,
  ":focus-visible": { default: ringRadius, ":last-child": bodyRadius },
} as const;

const utilityCell = {
  any: "[data-utility]",
  besideAnother: "[data-utility]:has(+ [data-utility])",
  rowNumber: '[data-utility="rowNumber"]',
} as const;

const utilityWidth = {
  default: null,
  '[data-utility="select"]': "var(--data-grid-select-width)",
  '[data-utility="reorder"]': "var(--data-grid-select-width)",
  [utilityCell.rowNumber]: "var(--data-grid-row-number-width)",
} as const;

const lineAfterACell = {
  default: "var(--data-grid-column-border-width)",
  ":last-child": 0,
  [utilityCell.besideAnother]: "var(--data-grid-utility-border-width)",
} as const;

const cellLook = {
  borderInlineEndColor: "var(--data-grid-border-color)",
  borderInlineEndStyle: "solid",
  borderInlineEndWidth: lineAfterACell,
  boxSizing: "border-box",
  height: "var(--data-grid-row-height)",
  minWidth: utilityWidth,
  overflow: { default: "clip", '[data-utility="select"]': "visible" },
  paddingInlineEnd: {
    default: "var(--data-grid-cell-padding-x)",
    [utilityCell.any]: 0,
    [utilityCell.rowNumber]: "var(--data-grid-cell-padding-x)",
  },
  paddingInlineStart: { default: "var(--data-grid-cell-padding-x)", [utilityCell.any]: 0 },
  textAlign: { default: "start", '[data-align="center"]': "center", '[data-align="end"]': "end" },
  width: utilityWidth,
} as const;

const selectionBox = {
  alignItems: "center",
  display: "flex",
  inset: 0,
  justifyContent: "center",
  overflow: "clip",
  position: "absolute",
} as const;

const floatingBar = "[data-floating-bar]";
const barInTheToolbarsPlace = "[data-selection-bar-visible]:not([data-floating-bar])";

const styles = stylex.create({
  root: {
    "--data-grid-border-color": tokens["--osechi-color-separator"],
    "--data-grid-cell-padding-x": {
      default: "0.625rem",
      '[data-size="xs"]': "0.5rem",
      '[data-size="md"]': "0.75rem",
      '[data-size="lg"]': "0.875rem",
      '[data-size="xl"]': "1rem",
    },
    "--data-grid-cell-padding-y": {
      default: "0.3125rem",
      '[data-size="xs"]': "0.25rem",
      '[data-size="md"]': "0.375rem",
      '[data-size="lg"]': "0.4375rem",
      '[data-size="xl"]': "0.5rem",
    },
    "--data-grid-column-border-width": {
      default: "0px",
      "[data-with-column-borders]": "0.0625rem",
    },
    "--data-grid-control-size": {
      default: "0.875rem",
      '[data-size="xs"]': "0.75rem",
      '[data-size="md"]': "1rem",
      '[data-size="lg"]': "1.125rem",
      '[data-size="xl"]': "1.25rem",
    },
    "--data-grid-frame-display": { default: "contents", [floatingBar]: "block" },
    "--data-grid-height": "auto",
    "--data-grid-header-end-direction": {
      default: "row",
      '[data-sort-indicator-position="inline"]': "row-reverse",
    },
    "--data-grid-hover-color": "initial",
    "--data-grid-icon-size": {
      default: "1rem",
      '[data-size="xs"]': "0.875rem",
      '[data-size="lg"]': "1.125rem",
      '[data-size="xl"]': "1.25rem",
    },
    "--data-grid-idle-sort-icon-opacity": { default: 0, '[data-sort-indicator="always"]': 1 },
    "--data-grid-label-grow": { default: 1, '[data-sort-indicator-position="inline"]': 0 },
    "--data-grid-min-height": "0px",
    "--data-grid-radius": trayRadius,
    "--data-grid-row-border-color": {
      default: "var(--data-grid-border-color)",
      '[data-row-borders="subtle"]': tokens["--osechi-color-fill"],
    },
    "--data-grid-row-border-width": { default: "0px", "[data-row-borders]": "0.0625rem" },
    "--data-grid-row-height": {
      default: "2rem",
      '[data-size="xs"]': "1.75rem",
      '[data-size="md"]': "2.25rem",
      '[data-size="lg"]': "2.75rem",
      '[data-size="xl"]': "3.25rem",
    },
    "--data-grid-dock-gap": "calc(0.5rem + max(0.5rem, env(safe-area-inset-bottom, 0px)))",
    "--data-grid-dock-height": "calc(var(--data-grid-toolbar-control-height) + 1rem)",
    "--data-grid-row-number-width": {
      default: "2.25rem",
      '[data-size="xs"]': "2rem",
      '[data-size="md"]': "2.5rem",
      '[data-size="lg"]': "2.75rem",
      '[data-size="xl"]': "3rem",
    },
    "--data-grid-select-width": {
      default: "1.75rem",
      '[data-size="xs"]': "1.5rem",
      '[data-size="md"]': "2rem",
      '[data-size="lg"]': "2.25rem",
      '[data-size="xl"]': "2.5rem",
    },
    "--data-grid-selection-hit-area": "0.5rem",
    "--data-grid-striped-color": tokens["--osechi-color-fill"],
    "--data-grid-text-overflow": { default: "ellipsis", '[data-text-overflow="clip"]': "clip" },
    "--data-grid-resize-area": {
      default: "0.75rem",
      [touch]: "calc(2 * var(--data-grid-cell-padding-x))",
    },
    "--data-grid-tick-size": { default: "1rem", "[data-with-column-borders]": "0px" },
    "--data-grid-utility-border-width": {
      default: "var(--data-grid-column-border-width)",
      '[data-with-column-borders="data"]': "0px",
    },
    "--data-grid-toolbar-control-height": {
      default: "calc(var(--data-grid-control-size) + 0.625rem)",
      [touch]: "max(2.25rem, calc(var(--data-grid-control-size) + 0.625rem))",
    },
    "--data-grid-toolbar-display": { default: "flex", [barInTheToolbarsPlace]: "none" },
    "--data-grid-toolbar-font-size": "max(0.6875rem, calc(var(--data-grid-font-size) - 0.0625rem))",
    "--data-grid-white-space": { default: "nowrap", '[data-text-overflow="wrap"]': "normal" },
    "--osechi-input-grey-ground": "100%",
    "--data-grid-border-style": { default: "none", "[data-with-table-border]": "solid" },
    "--data-grid-font-size": {
      default: "0.8125rem",
      '[data-size="xs"]': "0.75rem",
      '[data-size="md"]': "0.875rem",
      '[data-size="lg"]': "0.9375rem",
      '[data-size="xl"]': "1rem",
    },
    backgroundColor: {
      default: tokens["--osechi-color-surface-secondary"],
      [floatingBar]: "transparent",
    },
    borderColor: "var(--data-grid-border-color)",
    borderRadius: "var(--data-grid-radius)",
    borderStyle: { default: "var(--data-grid-border-style)", [floatingBar]: "none" },
    borderWidth: "0.0625rem",
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    fontSize: "var(--data-grid-font-size)",
    fontVariantNumeric: { default: null, "[data-tabular-nums]": "tabular-nums" },
    lineHeight: 1.55,
    overflow: { default: "clip", [floatingBar]: "visible" },
    paddingBottom: { default: "0.25rem", [floatingBar]: 0 },
    paddingInline: { default: "0.25rem", [floatingBar]: 0 },
    position: "relative",
  },
  frame: {
    backgroundColor: tokens["--osechi-color-surface-secondary"],
    borderColor: "var(--data-grid-border-color)",
    borderRadius: "var(--data-grid-radius)",
    borderStyle: "var(--data-grid-border-style)",
    borderWidth: "0.0625rem",
    display: "var(--data-grid-frame-display, contents)",
    overflow: "clip",
    paddingBottom: "0.25rem",
    paddingInline: "0.25rem",
    position: "relative",
  },
  scrollContainer: {
    display: { default: "grid", "[data-native]": "block" },
    gridTemplateColumns: "minmax(0, 1fr)",
    gridTemplateRows: "minmax(0, 1fr)",
    height: "var(--data-grid-height)",
    minHeight: "var(--data-grid-min-height)",
    overflow: { default: null, "[data-native]": "auto" },
  },
  table: {
    borderCollapse: "separate",
    borderSpacing: 0,
    tableLayout: { default: "fixed", '[data-layout="auto"]': "auto" },
    width: "100%",
  },
  thead: {},
  tbody: {
    backgroundColor: tokens["--osechi-color-surface"],
    clipPath: `inset(0 round ${bodyRadius})`,
  },
  tr: {
    "--data-grid-last-cell-border-width": {
      default: "0px",
      '[data-resize-buffer="row"]': "var(--data-grid-column-border-width)",
    },
    "--data-grid-line-width": {
      default: "var(--data-grid-row-border-width)",
      ":first-child": "0px",
    },
    position: { default: null, "[data-moving]": "relative" },
    boxShadow: { default: null, "[data-moving]": tokens["--osechi-shadow-lg"] },
    translate: {
      default: null,
      "[data-dragging]":
        "0 clamp(var(--drag-min, 0px), var(--drag-y, 0px) + var(--drag-scrolled, 0px), var(--drag-max, 0px))",
    },
    zIndex: { default: null, "[data-moving]": 1 },
    backgroundImage: {
      default: null,
      "[data-moving]": `linear-gradient(${tokens["--osechi-color-surface-secondary"]}, ${tokens["--osechi-color-surface-secondary"]})`,
    },
    backgroundColor: {
      default: null,
      [striped]: "var(--data-grid-striped-color)",
      [hovered]: {
        default: null,
        [canHover]: `var(--data-grid-hover-color, color-mix(in oklab, ${tokens["--osechi-color-surface"]} 40%, ${tokens["--osechi-color-surface-secondary"]}))`,
      },
      [pressed]: `var(--data-grid-hover-color, color-mix(in oklab, ${tokens["--osechi-color-surface"]} 40%, ${tokens["--osechi-color-surface-secondary"]}))`,
      [`${striped}${hovered}`]: {
        default: null,
        [canHover]: `var(--data-grid-hover-color, color-mix(in oklab, ${tokens["--osechi-color-text"]} 5%, ${tokens["--osechi-color-fill"]}))`,
      },
      [`${striped}${pressed}`]: `var(--data-grid-hover-color, color-mix(in oklab, ${tokens["--osechi-color-text"]} 5%, ${tokens["--osechi-color-fill"]}))`,
      "[data-selected]": `color-mix(in oklab, ${tokens["--osechi-color-surface"]} 10%, ${tokens["--osechi-color-surface-secondary"]})`,
    },
    borderEndEndRadius: ringAtTheBottom,
    borderEndStartRadius: ringAtTheBottom,
    borderStartEndRadius: ringAtTheTop,
    borderStartStartRadius: ringAtTheTop,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    "::after": {
      borderBlockStartColor: "var(--data-grid-row-border-color)",
      borderBlockStartStyle: "solid",
      borderBlockStartWidth: {
        default: 0,
        '[data-resize-buffer="row"]': "var(--data-grid-line-width)",
      },
      content: { default: null, "[data-resize-buffer]": '""' },
      display: "table-cell",
    },
  },
  th: {
    ...cellLook,
    "--data-grid-header-direction": {
      default: "row",
      '[data-align="end"]': "var(--data-grid-header-end-direction)",
    },
    "--data-grid-header-justify": { default: "flex-start", '[data-align="center"]': "center" },
    "--data-grid-resize-overhang": {
      default: "calc(var(--data-grid-resize-area) / 2)",
      [withNothingToOverhang]: "0rem",
    },
    "--data-grid-resize-width": {
      default: "var(--data-grid-resize-area)",
      [withNothingToOverhang]: "var(--data-grid-cell-padding-x)",
    },
    backgroundColor: tokens["--osechi-color-surface-secondary"],
    color: tokens["--osechi-color-muted"],
    borderBlockEndColor: "var(--data-grid-border-color)",
    borderBlockEndStyle: "solid",
    borderBlockEndWidth: { default: 0, "[data-header-group]": "0.0625rem" },
    fontWeight: tokens["--osechi-font-weight-medium"],
    overflow: { default: "visible", [utilityCell.rowNumber]: "clip" },
    paddingBlock: 0,
    paddingInlineEnd: { default: 0, [utilityCell.rowNumber]: "var(--data-grid-cell-padding-x)" },
    paddingInlineStart: 0,
    position: "relative",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    "::after": {
      backgroundColor: "var(--data-grid-border-color)",
      content: { default: null, ":not(:first-child, [data-resize-buffer])": '""' },
      height: "var(--data-grid-tick-size)",
      insetInlineStart: 0,
      pointerEvents: "none",
      position: "absolute",
      top: "50%",
      transform: "translateY(-50%)",
      width: "0.0625rem",
    },
  },
  headerCell: {
    "--data-grid-label-room": { default: "0.375rem", ":is(button)": "0rem" },
    "--data-grid-sort-icon-opacity": {
      default: "var(--data-grid-idle-sort-icon-opacity)",
      ":active": 1,
      ":focus-visible": 1,
      ":hover": { default: null, [canHover]: 1 },
    },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: { default: null, ":is(button)": "none" },
    alignItems: "center",
    appearance: "none",
    backgroundColor: "transparent",
    borderRadius: ringRadius,
    borderWidth: 0,
    boxSizing: "border-box",
    color: {
      default: "inherit",
      ":is(button):active": tokens["--osechi-color-text"],
      ":is(button):hover": { default: null, [canHover]: tokens["--osechi-color-text"] },
    },
    cursor: { default: null, ":is(button)": tokens["--osechi-cursor-type"] },
    display: "flex",
    flexDirection: "var(--data-grid-header-direction)",
    font: "inherit",
    gap: "0.25rem",
    height: { default: null, ":is(button)": "100%" },
    justifyContent: "var(--data-grid-header-justify)",
    minWidth: 0,
    overflowX: "clip",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    paddingBlock: 0,
    paddingInline: "var(--data-grid-cell-padding-x)",
    position: { default: null, ":focus-visible": "relative" },
    textAlign: "inherit",
    touchAction: { default: null, ":is(button)": "manipulation" },
    userSelect: { default: null, ":is(button)": "none" },
    width: "100%",
    zIndex: { default: null, ":focus-visible": 1 },
  },
  headerLabel: {
    flexGrow: "var(--data-grid-label-grow)",
    margin: "calc(-1 * var(--data-grid-label-room))",
    minWidth: 0,
    overflow: "hidden",
    padding: "var(--data-grid-label-room)",
    textOverflow: "ellipsis",
  },
  sortIcon: {
    alignItems: "center",
    display: "inline-flex",
    flexShrink: 0,
    height: "var(--data-grid-icon-size)",
    justifyContent: "center",
    opacity: { default: "var(--data-grid-sort-icon-opacity)", "[data-sorted]": 1 },
    transform: { default: null, '[data-sorted="asc"]': "rotate(180deg)" },
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: { default: "transform", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: "var(--data-grid-icon-size)",
  },
  resizeHandle: {
    "--data-grid-resize-bar-color": {
      default: tokens["--osechi-color-muted"],
      ":hover": { default: null, [canHover]: tokens["--osechi-color-text"] },
      "[data-resizing]": focusRing.color,
    },
    "--data-grid-resize-bar-system-color": {
      default: "CanvasText",
      "[data-resizing]": "Highlight",
    },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    bottom: 0,
    cursor: "col-resize",
    display: "flex",
    insetInlineEnd: "calc(-1 * var(--data-grid-resize-overhang))",
    justifyContent: "center",
    position: "absolute",
    top: 0,
    touchAction: "none",
    userSelect: "none",
    width: "var(--data-grid-resize-width)",
    zIndex: 2,
    "::before": {
      backgroundColor: {
        default: "var(--data-grid-resize-bar-color)",
        [forcedColors]: "var(--data-grid-resize-bar-system-color)",
      },
      content: '""',
      height: "max(var(--data-grid-tick-size), min(1.5rem, 50%))",
      marginInlineStart: "0.0625rem",
      transitionDuration: tokens["--osechi-duration-fast"],
      transitionProperty: { default: "background-color", [reducedMotion]: "none" },
      width: "0.0625rem",
    },
  },
  resizeGuide: {
    backgroundColor: focusRing.color,
    pointerEvents: "none",
    position: "absolute",
    width: "0.0625rem",
    zIndex: 4,
  },
  td: {
    ...cellLook,
    borderInlineEndWidth: {
      ...lineAfterACell,
      ":last-child": "var(--data-grid-last-cell-border-width)",
    },
    borderBlockStartColor: "var(--data-grid-row-border-color)",
    borderBlockStartStyle: "solid",
    borderBlockStartWidth: "var(--data-grid-line-width)",
    overflowWrap: "break-word",
    paddingBlock: "var(--data-grid-cell-padding-y)",
    position: {
      default: null,
      '[data-utility="select"]': "relative",
      '[data-utility="reorder"]': "relative",
    },
    textOverflow: "var(--data-grid-text-overflow)",
    whiteSpace: "var(--data-grid-white-space)",
  },
  selectAllCheckbox: selectionBox,
  selectionCheckbox: selectionBox,
  selectionControl: {
    "::before": {
      content: '""',
      insetBlock: "calc(-1 * var(--data-grid-selection-hit-area))",
      insetInlineEnd: 0,
      insetInlineStart: "calc(-1 * var(--data-grid-selection-hit-area))",
      position: "absolute",
    },
  },
  dragHandle: {
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    appearance: "none",
    backgroundColor: "transparent",
    borderRadius: ringRadius,
    borderWidth: 0,
    color: {
      default: tokens["--osechi-color-muted"],
      ":active": tokens["--osechi-color-text"],
      ":hover": { default: null, [canHover]: tokens["--osechi-color-text"] },
    },
    cursor: { default: "grab", ":active": "grabbing" },
    display: "flex",
    font: "inherit",
    inset: 0,
    justifyContent: "center",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: 0,
    position: "absolute",
    touchAction: "none",
    userSelect: "none",
  },
  rowNumber: {
    fontVariantNumeric: "tabular-nums",
    textAlign: "end",
    whiteSpace: "nowrap",
  },
  emptyState: {
    backgroundColor: tokens["--osechi-color-surface"],
    color: tokens["--osechi-color-muted"],
    paddingBlock: "1.5rem",
    textAlign: "center",
    whiteSpace: "normal",
  },
});

export type DataGridProps<Data extends RowData = RowData> = ElementProps<
  "div",
  typeof styles,
  {
    /** `DataGrid.Toolbar` and `DataGrid.SelectionBar`, and what stands under the rows. */
    children?: JSX.Element;
    /** The state to show, from `createDataGrid`. Without it the grid makes its own from `data` and `columns`. */
    store?: DataGridStore<Data> | undefined;
    /** The records, for a grid with no `store`. */
    data?: readonly Data[];
    /** The columns, for a grid with no `store`. */
    columns?: readonly DataGridColumnDef<Data>[];
    /** The size of the rows and of the text, over the one of `store`. */
    size?: DataGridSize;
    /** Draws a line around the grid, on unless `false`. */
    withTableBorder?: boolean;
    /** Draws a line between the rows, on unless `false`. `subtle` draws a fainter one, which keeps its own colour. */
    withRowBorders?: boolean | "subtle";
    /** Draws a line between the columns. `data` leaves it out beside the boxes and the row numbers. */
    withColumnBorders?: boolean | "data";
    /** The corners of the grid: a key of the `radius` scale, a number of pixels or any CSS length. */
    radius?: VariableProp<typeof dataGridVariables, "data-grid-radius">;
    /** The colour of every line of the grid, but the `subtle` ones between the rows: a palette, a palette's shade or any CSS colour. */
    borderColor?: OsechiColor;
    /** Fills every other row, from the first row with `odd` or `true` and from the second with `even`. */
    striped?: boolean | "odd" | "even";
    /** The colour of the rows `striped` fills: a palette, a palette's shade or any CSS colour. */
    stripedColor?: OsechiColor;
    /** Fills the row that the pointer is over. */
    highlightOnHover?: boolean;
    /** The colour of the row `highlightOnHover` fills: a palette, a palette's shade or any CSS colour. */
    highlightOnHoverColor?: OsechiColor;
    /** Gives every digit the same width, so that the numbers of a column line up. */
    tabularNums?: boolean;
    /** With `fixed` the `size` of each column sets its width and the last one takes the rest. With `auto` the content sets them. */
    tableLayout?: "fixed" | "auto";
    /** What a cell of a row does with text wider than it: ends it with an ellipsis, wraps it or cuts it. A header always ends it with an ellipsis. */
    textOverflow?: "ellipsis" | "wrap" | "clip";
    /** Shown in one cell over all columns while there are no rows. A function receives the number of records, or `rowCount` when it is given, and the table. */
    emptyState?: JSX.Element | ((payload: DataGridEmptyStatePayload<Data>) => JSX.Element);
    /** When a sortable column shows the icon of no sort: under the pointer and with keyboard focus, or `always`. */
    sortIndicator?: "hover" | "always";
    /** Where the sort icon stands: at the far edge of the header, or `inline` beside its label. */
    sortIndicatorPosition?: "trailing" | "inline";
    /** Adds a resize handle to the last visible column when column resizing is enabled, keeping a fill column after it in `fixed` layout. */
    withLastColumnResizing?: boolean;
    /** How far over, under and before a box a press still counts, up to the edge of its cell. 8 pixels unless given. `0` leaves the least size that a finger needs. */
    selectionHitArea?: VariableProp<typeof dataGridVariables, "data-grid-selection-hit-area">;
    /** The names of the boxes and the header of the row numbers, for another language. */
    labels?: Partial<DataGridLabels>;
    /** The height of the rows and the header together, which then scroll inside the grid. `h` and `mah` cut the rows off instead. */
    height?: VariableProp<typeof dataGridVariables, "data-grid-height">;
    /** The least height of the rows and the header together. */
    minHeight?: VariableProp<typeof dataGridVariables, "data-grid-min-height">;
    /** Scrolls in a ScrollArea, on unless `false`, which leaves the scrollbars of the browser. */
    withScrollArea?: boolean;
    /** The props of the ScrollArea, over the ones the grid gives it. */
    scrollAreaProps?: ScrollAreaProps;
  } & SortIcons &
    GridFeatureProps<Data>,
  DataGridSubPart
>;

type FixedProps = Parameters<ReturnType<typeof withProps<DataGridProps>>>[0];

type FixedDataGrid = {
  <Data extends RowData>(props: DataGridProps<Data>): JSX.Element;
  extend: typeof extend<DataGridProps>;
  withProps: (fixed: FixedProps) => FixedDataGrid;
  ClearFilters: typeof DataGridClearFilters;
  FilterChip: typeof DataGridFilterChip;
  NumberFilter: typeof DataGridNumberFilter;
  SelectFilter: typeof DataGridSelectFilter;
  TextFilter: typeof DataGridTextFilter;
  ToggleFilter: typeof DataGridToggleFilter;
  Toolbar: typeof DataGridToolbar;
  GlobalFilter: typeof DataGridGlobalFilter;
  Footer: typeof DataGridFooter;
  RowCount: typeof DataGridRowCount;
  SelectionBar: typeof DataGridSelectionBar;
  ClearSelection: typeof DataGridClearSelection;
};

const defaults = defaultsOf<DataGridProps>(dataGridVariables)({
  withTableBorder: true,
  withRowBorders: true,
  tableLayout: "fixed",
  textOverflow: "ellipsis",
  sortIndicator: "hover",
  sortIndicatorPosition: "trailing",
  withScrollArea: true,
});

function rowBordersOf(borders: DataGridProps["withRowBorders"]): string | undefined {
  if (!borders) return undefined;
  return borders === "subtle" ? "subtle" : "all";
}

function isStriped(striped: DataGridProps["striped"], index: number): boolean {
  if (!striped) return false;
  return (striped === "even") === (index % 2 === 1);
}

export function DataGrid<Data extends RowData>(rawProps: DataGridProps<Data>) {
  const props = withDefaults(defaults, rawProps);
  const own = props as DataGridProps<Data>;
  const theme = useTheme();
  const store = createMemo(
    () =>
      own.store ??
      createDataGrid<Data>({ data: () => own.data ?? [], columns: () => own.columns ?? [] }),
  );
  const table = () => store().table;
  const leaves = createMemo(() => [
    ...table().getStartVisibleLeafColumns(),
    ...table().getCenterVisibleLeafColumns(),
    ...table().getEndVisibleLeafColumns(),
  ]);
  const size = () => props.size ?? store().size;
  const isFixed = () => props.tableLayout !== "auto";
  const hasColumnWidths = () => isFixed() || store().withColumnResizing;
  const withLastColumnResizeBuffer = createMemo(
    () =>
      Boolean(props.withLastColumnResizing) &&
      store().withColumnResizing &&
      isFixed() &&
      Boolean(leaves().at(-1)?.getCanResize()),
  );
  const resizesLast = () =>
    isFixed() ? withLastColumnResizeBuffer() : Boolean(props.withLastColumnResizing);
  let scroller: HTMLDivElement | undefined;
  let region: HTMLTableElement | undefined;
  const order = createRowOrder<Data>({ store, region: () => region, labels: () => props.labels });
  const { rows } = order;
  const numberBefore = () => {
    const { pageIndex, pageSize } = store().pagination;
    return store().withPagination && Number.isFinite(pageSize) ? pageIndex * pageSize : 0;
  };
  createKeptFocus(() => region, rows);
  const resize = createColumnResize({ store, scroller: () => scroller });
  const fit = (header: DataGridHeader<Data>) => {
    if (!region) return;
    autosizeColumns(table(), region, {
      columnIds: resizableLeaves(header).map((column) => column.id),
    });
  };
  const attributes = createGridAttributes<Data>({ props: own, order, rows });
  const hasRows = createMemo(() => rows().length > 0);
  const emptyState = children(() => {
    if (hasRows()) return undefined;
    const given = own.emptyState;
    if (typeof given !== "function") return given;
    return given({
      rowCount: table().options.rowCount ?? table().getCoreRowModel().rows.length,
      filteredRowCount: table().getFilteredRowModel().rows.length,
      isFiltered: isFiltered(table()),
      table: table(),
    });
  });
  const { root, part } = createParts(dataGridVariables, styles, props, {
    keep: [
      "borderColor",
      "children",
      "columns",
      "data",
      "emptyState",
      "getRowProps",
      "height",
      "highlightOnHover",
      "highlightOnHoverColor",
      "labels",
      "minHeight",
      "onCellClick",
      "onRowClick",
      "onRowDoubleClick",
      "radius",
      "scrollAreaProps",
      "selectOnRowClick",
      "selectionHitArea",
      "size",
      "sortIndicator",
      "sortIndicatorPosition",
      "sortedIcon",
      "store",
      "striped",
      "stripedColor",
      "tableLayout",
      "tabularNums",
      "textOverflow",
      "unsortedIcon",
      "withColumnBorders",
      "withLastColumnResizing",
      "withRowBorders",
      "withScrollArea",
      "withTableBorder",
    ],
    variables: {
      "data-grid-border-color": "borderColor",
      "data-grid-height": "height",
      "data-grid-hover-color": "highlightOnHoverColor",
      "data-grid-min-height": "minHeight",
      "data-grid-radius": "radius",
      "data-grid-selection-hit-area": "selectionHitArea",
      "data-grid-striped-color": "stripedColor",
    },
    mod: () => [
      sizeMod(size()),
      {
        lastColumnResizeBuffer: withLastColumnResizeBuffer(),
        sortIndicator: props.sortIndicator,
        sortIndicatorPosition: props.sortIndicatorPosition,
        rowBorders: rowBordersOf(props.withRowBorders),
        tabularNums: props.tabularNums,
        textOverflow: props.textOverflow,
        withColumnBorders: props.withColumnBorders,
        withTableBorder: props.withTableBorder,
      },
    ],
  });
  const utilityLook: UtilityLook = {
    get labels() {
      return props.labels;
    },
    part,
    get unstyled() {
      return props.unstyled;
    },
  };
  const guide = part("resizeGuide");
  const controls = createGridControls(store);
  return (
    <InTheGrid
      given={props.children}
      value={merge(controls, {
        label: (name: WrittenLabel) => labelOf(props.labels, name),
        carried: carrierOf<DataGridSubPart>("DataGrid", props, theme, { passesUnstyled: true }),
      })}
    >
      {(slots) => (
        <div
          {...root}
          data-floating-bar={slots.floating}
          data-selection-bar-visible={
            slots.hasSelectionBar && controls.selectedCount > 0 ? "" : undefined
          }
        >
          <div {...part("frame")}>
            <GridPieces slots={slots}>
              <div
                ref={(element) => {
                  scroller = element;
                }}
                {...part("scrollContainer")}
                data-native={props.withScrollArea ? undefined : ""}
              >
                <GridScroller
                  inScrollArea={props.withScrollArea}
                  limitsHeight={props.height !== undefined}
                  scrollAreaProps={props.scrollAreaProps}
                  unstyled={props.unstyled}
                >
                  <table
                    ref={(element) => {
                      region = element;
                    }}
                    {...part("table", () => ({
                      style: hasColumnWidths() ? { "min-width": widthOfAll(leaves()) } : undefined,
                    }))}
                    data-layout={props.tableLayout}
                  >
                    <Show when={hasColumnWidths()}>
                      <GridColumns
                        columns={leaves()}
                        fillLast={isFixed() && !withLastColumnResizeBuffer()}
                        withBuffer={withLastColumnResizeBuffer()}
                      />
                    </Show>
                    <thead {...part("thead")}>
                      <For each={table().getHeaderGroups()} keyed={(group) => group.id}>
                        {(group) => (
                          <tr>
                            <For each={group().headers} keyed={headerKey}>
                              {(header, index) => (
                                <th
                                  {...part("th")}
                                  {...headerAttributes(header())}
                                  scope="col"
                                  colspan={header().colSpan}
                                >
                                  <Show
                                    when={utilityOf(header().column)}
                                    fallback={
                                      <HeaderCell header={header()} icons={props} part={part} />
                                    }
                                  >
                                    {(name) => (
                                      <Show when={!header().isPlaceholder}>
                                        <UtilityHeader
                                          {...utilityLook}
                                          name={name()}
                                          table={header().column.table}
                                        />
                                      </Show>
                                    )}
                                  </Show>
                                  <Show
                                    when={
                                      (index() < group().headers.length - 1 || resizesLast()) &&
                                      resizableLeaves(header()).length > 0
                                    }
                                  >
                                    <ResizeHandle
                                      header={header()}
                                      part={part}
                                      resize={resize}
                                      onFit={() => fit(header())}
                                    />
                                  </Show>
                                </th>
                              )}
                            </For>
                            <Show when={withLastColumnResizeBuffer()}>
                              <HeaderFiller part={part} />
                            </Show>
                          </tr>
                        )}
                      </For>
                    </thead>
                    <tbody {...part("tbody")}>
                      <For
                        each={rows()}
                        keyed={(row) => row.id}
                        fallback={
                          <Show when={rendersSomething(emptyState())}>
                            <tr {...part("tr")} data-empty-row="">
                              <td
                                {...part("td")}
                                colspan={leaves().length + (withLastColumnResizeBuffer() ? 1 : 0)}
                              >
                                <div {...part("emptyState")}>{emptyState()}</div>
                              </td>
                            </tr>
                          </Show>
                        }
                      >
                        {(row, index) => (
                          <MadeOnce make={() => attributes.ofRow(row)}>
                            {(ofRow) => (
                              <tr
                                {...part("tr", () => ({
                                  class: ofRow.given().class,
                                  style: ofRow.given().style,
                                }))}
                                {...ofRow.attributes}
                                data-resize-buffer={
                                  withLastColumnResizeBuffer() ? "row" : undefined
                                }
                                data-row-id={row().id}
                                data-row-index={index()}
                                data-striped={isStriped(props.striped, index()) ? "" : undefined}
                                data-hover={props.highlightOnHover ? "" : undefined}
                              >
                                <For
                                  each={row().getVisibleCells()}
                                  keyed={(cell) => cell.column.id}
                                >
                                  {(cell) => (
                                    <MadeOnce
                                      make={() => ({
                                        attributes: attributes.ofCell(cell),
                                        utility: utilityOf(cell().column),
                                      })}
                                    >
                                      {(ofCell) => (
                                        <td
                                          {...part("td")}
                                          {...ofCell.attributes}
                                          data-column-id={cell().column.id}
                                          data-utility={ofCell.utility}
                                          data-align={cell().column.columnDef.meta?.align}
                                        >
                                          {ofCell.utility ? (
                                            <UtilityCell
                                              {...utilityLook}
                                              name={ofCell.utility}
                                              order={order}
                                              row={row()}
                                              number={numberBefore() + index() + 1}
                                            />
                                          ) : (
                                            <CellContent cell={cell()} />
                                          )}
                                        </td>
                                      )}
                                    </MadeOnce>
                                  )}
                                </For>
                              </tr>
                            )}
                          </MadeOnce>
                        )}
                      </For>
                    </tbody>
                  </table>
                </GridScroller>
              </div>
              <Show when={resize.held()}>
                <div ref={resize.guideRef} {...guide} />
              </Show>
            </GridPieces>
          </div>
          <FloatingPiece slots={slots} unstyled={props.unstyled} />
        </div>
      )}
    </InTheGrid>
  );
}

DataGrid.Toolbar = DataGridToolbar;
DataGrid.GlobalFilter = DataGridGlobalFilter;
DataGrid.ClearFilters = DataGridClearFilters;
DataGrid.FilterChip = DataGridFilterChip;
DataGrid.NumberFilter = DataGridNumberFilter;
DataGrid.SelectFilter = DataGridSelectFilter;
DataGrid.TextFilter = DataGridTextFilter;
DataGrid.ToggleFilter = DataGridToggleFilter;
DataGrid.Footer = DataGridFooter;
DataGrid.RowCount = DataGridRowCount;
DataGrid.SelectionBar = DataGridSelectionBar;
DataGrid.ClearSelection = DataGridClearSelection;
DataGrid.classes = {
  root: stableClass("DataGrid", "root"),
  frame: stableClass("DataGrid", "frame"),
  scrollContainer: stableClass("DataGrid", "scrollContainer"),
  table: stableClass("DataGrid", "table"),
  thead: stableClass("DataGrid", "thead"),
  tbody: stableClass("DataGrid", "tbody"),
  tr: stableClass("DataGrid", "tr"),
  th: stableClass("DataGrid", "th"),
  headerCell: stableClass("DataGrid", "headerCell"),
  headerLabel: stableClass("DataGrid", "headerLabel"),
  sortIcon: stableClass("DataGrid", "sortIcon"),
  resizeHandle: stableClass("DataGrid", "resizeHandle"),
  resizeGuide: stableClass("DataGrid", "resizeGuide"),
  td: stableClass("DataGrid", "td"),
  selectAllCheckbox: stableClass("DataGrid", "selectAllCheckbox"),
  selectionCheckbox: stableClass("DataGrid", "selectionCheckbox"),
  selectionControl: stableClass("DataGrid", "selectionControl"),
  dragHandle: stableClass("DataGrid", "dragHandle"),
  rowNumber: stableClass("DataGrid", "rowNumber"),
  emptyState: stableClass("DataGrid", "emptyState"),
  toolbar: stableClass("DataGrid", "toolbar"),
  globalFilter: stableClass("DataGrid", "globalFilter"),
  rowCount: stableClass("DataGrid", "rowCount"),
  clearFilters: stableClass("DataGrid", "clearFilters"),
  filterChip: stableClass("DataGrid", "filterChip"),
  filterChipControl: stableClass("DataGrid", "filterChipControl"),
  filterChipLabel: stableClass("DataGrid", "filterChipLabel"),
  filterChipOperator: stableClass("DataGrid", "filterChipOperator"),
  filterChipValue: stableClass("DataGrid", "filterChipValue"),
  filterChipClear: stableClass("DataGrid", "filterChipClear"),
  filterChipDropdown: stableClass("DataGrid", "filterChipDropdown"),
  footer: stableClass("DataGrid", "footer"),
  footerStatus: stableClass("DataGrid", "footerStatus"),
  footerPageSize: stableClass("DataGrid", "footerPageSize"),
  footerPagination: stableClass("DataGrid", "footerPagination"),
  footerPages: stableClass("DataGrid", "footerPages"),
  selectionBar: stableClass("DataGrid", "selectionBar"),
  selectionBarCount: stableClass("DataGrid", "selectionBarCount"),
  selectionBarClose: stableClass("DataGrid", "selectionBarClose"),
  clearSelection: stableClass("DataGrid", "clearSelection"),
};
DataGrid.extend = extend<DataGridProps>;
DataGrid.withProps = withProps(DataGrid) as (fixed: FixedProps) => FixedDataGrid;
