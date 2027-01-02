import type { CompiledPart } from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { writingDirection } from "@osechi/core/authoring/writing-direction.stylex";
import * as stylex from "@stylexjs/stylex";

const withNothingToOverhang =
  ":is(:last-child, :has(+ :is([data-resize-buffer], [data-utility], [data-pinned])))";
const onRightToLeft = `:where(${writingDirection.rightToLeft})`;
const canHover = "@media (hover: hover)";
const forcedColors = "@media (forced-colors: active)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const touch = "@media (pointer: coarse)";
const striped = "[data-striped]:not([data-selected], [data-moving])";
const hovered = "[data-hover]:not([data-selected], [data-moving]):hover";
const pressed =
  ":is([data-hover], [data-takes-press], [data-expands-on-press]):not([data-selected], [data-moving]):active";
const pinnedCell = ":is([data-pinned], [data-pinned] > *)";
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

const pinnedEdge = {
  start: '[data-pinned="start"][data-pinned-edge]',
  end: '[data-pinned="end"][data-pinned-edge]',
} as const;

const towardsEnd = "var(--data-grid-towards-end)";
const line = "var(--data-grid-border-color)";
const startShade = "var(--data-grid-start-shade)";
const endShade = "var(--data-grid-end-shade)";
const edgeShade =
  "var(--osechic-in-dark, rgb(0 0 0 / 0.03)) var(--osechic-in-light, rgb(0 0 0 / 0.14))";
const rowColor = "var(--data-grid-row-color)";
const rowFill = `linear-gradient(${rowColor}, ${rowColor})`;

const utilityWidth = {
  default: null,
  ':is([data-utility="select"], [data-utility="reorder"], [data-utility="expand"])':
    "var(--data-grid-select-width)",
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
  boxShadow: {
    default: null,
    [pinnedEdge.start]: `calc(${towardsEnd} * var(--data-grid-start-line-width)) 0 0 ${line}, calc(${towardsEnd} * 2px) 0 0 ${startShade}, calc(${towardsEnd} * 4px) 0 0 ${startShade}, calc(${towardsEnd} * 6px) 0 0 ${startShade}, calc(${towardsEnd} * 8px) 0 0 ${startShade}`,
    [pinnedEdge.end]: `calc(${towardsEnd} * -0.0625rem) 0 0 ${line}, calc(${towardsEnd} * -2px) 0 0 ${endShade}, calc(${towardsEnd} * -4px) 0 0 ${endShade}, calc(${towardsEnd} * -6px) 0 0 ${endShade}, calc(${towardsEnd} * -8px) 0 0 ${endShade}`,
  },
  boxSizing: "border-box",
  height: "var(--data-grid-row-height)",
  insetInlineEnd: {
    default: null,
    '[data-pinned="end"]':
      "calc(var(--data-grid-pinned-offset) - var(--scrollarea-room-after, 0px))",
  },
  insetInlineStart: { default: null, '[data-pinned="start"]': "var(--data-grid-pinned-offset)" },
  minWidth: utilityWidth,
  overflow: {
    default: "clip",
    "[data-tree-cell]": "clip visible",
    '[data-utility="select"]': "visible",
  },
  paddingInlineEnd: {
    default: "var(--data-grid-cell-padding-x)",
    [utilityCell.any]: 0,
    [utilityCell.rowNumber]: "var(--data-grid-cell-padding-x)",
  },
  paddingInlineStart: { default: "var(--data-grid-cell-padding-x)", [utilityCell.any]: 0 },
  scrollMarginInlineEnd: {
    default: "var(--data-grid-end-width)",
    "[data-pinned]": 0,
  },
  scrollMarginInlineStart: {
    default: "var(--data-grid-start-width)",
    "[data-pinned]": 0,
  },
  textAlign: { default: "start", '[data-align="center"]': "center", '[data-align="end"]': "end" },
  width: utilityWidth,
  zIndex: { default: null, "[data-pinned]": 2 },
} as const;

const toggleLook = {
  "--data-grid-chevron-motion": {
    default: `rotate ${tokens["--osechi-duration-fast"]} ${tokens["--osechi-ease-out"]}`,
    [reducedMotion]: "none",
  },
  "--data-grid-chevron-turn": {
    default: "calc(-90deg * var(--data-grid-towards-end))",
    '[aria-expanded="true"]': "0deg",
  },
  WebkitTapHighlightColor: "transparent",
  alignItems: "center",
  appearance: "none",
  backgroundColor: "transparent",
  borderRadius: tokens["--osechi-radius-lg"],
  borderWidth: 0,
  color: {
    default: tokens["--osechi-color-muted"],
    ":active": tokens["--osechi-color-text"],
    ":hover": { default: null, [canHover]: tokens["--osechi-color-text"] },
  },
  cursor: { default: tokens["--osechi-cursor-type"], "[data-leaf]": null },
  display: "flex",
  justifyContent: "center",
  outlineColor: focusRing.color,
  outlineOffset: focusRing.inside,
  outlineStyle: { default: "none", ":focus-visible": "solid" },
  outlineWidth: focusRing.width,
  padding: 0,
  touchAction: "manipulation",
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
    "--data-grid-end-shade": {
      default: "transparent",
      "[data-overflow-end]": edgeShade,
    },
    "--data-grid-expanded-color": {
      default: "transparent",
      "[data-tinted-expanded-rows]": "var(--data-grid-striped-color)",
    },
    "--data-grid-expanded-line-width": {
      default: "var(--data-grid-row-border-width)",
      "[data-tinted-expanded-rows]": "0px",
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
    "--data-grid-start-line-width": {
      default: "0.0625rem",
      "[data-with-column-borders]": "0px",
    },
    "--data-grid-start-shade": {
      default: "transparent",
      "[data-overflow-start]": edgeShade,
    },
    "--data-grid-sticky-header-offset": "0px",
    "--data-grid-striped-color": tokens["--osechi-color-fill"],
    "--data-grid-text-overflow": { default: "ellipsis", '[data-text-overflow="clip"]': "clip" },
    "--data-grid-resize-area": {
      default: "0.75rem",
      [touch]: "calc(2 * var(--data-grid-cell-padding-x))",
    },
    "--data-grid-tick-size": { default: "1rem", "[data-with-column-borders]": "0px" },
    "--data-grid-tree-indent": {
      default: "1.25rem",
      '[data-size="xs"]': "1.125rem",
      '[data-size="md"]': "1.375rem",
      '[data-size="lg"]': "1.5rem",
      '[data-size="xl"]': "1.75rem",
    },
    "--data-grid-towards-end": { default: 1, [onRightToLeft]: -1 },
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
    "--data-grid-bottom-height": "0px",
    "--data-grid-end-width": "0px",
    "--data-grid-start-width": "0px",
    "--data-grid-top-height": "0px",
    "--data-grid-top-inset": "0px",
    borderCollapse: "separate",
    borderSpacing: 0,
    isolation: "isolate",
    tableLayout: { default: "fixed", '[data-layout="auto"]': "auto" },
    width: "100%",
  },
  thead: {
    position: { default: null, "[data-sticky]": "sticky" },
    top: { default: null, "[data-sticky]": "var(--data-grid-sticky-header-offset)" },
    zIndex: { default: null, "[data-sticky]": 4 },
  },
  tbody: {
    "--data-grid-row-inset-bottom": {
      default: "var(--data-grid-bottom-height)",
      "[data-pinned]": "0px",
    },
    "--data-grid-row-inset-top": {
      default: "calc(var(--data-grid-top-inset) + var(--data-grid-top-height))",
      "[data-pinned]": "0px",
    },
    backgroundColor: {
      default: tokens["--osechi-color-surface"],
      "[data-pinned]": tokens["--osechi-color-surface-secondary"],
    },
    bottom: {
      default: null,
      '[data-pinned="bottom"]': "calc(-1 * var(--scrollarea-room-below, 0px))",
    },
    clipPath: {
      default: `inset(0 round ${bodyRadius})`,
      "[data-pinned]": "none",
      "[data-after-pinned]:not([data-before-pinned])": `inset(0 round 0 0 ${bodyRadius} ${bodyRadius})`,
      "[data-after-pinned][data-before-pinned]": "none",
      "[data-before-pinned]:not([data-after-pinned])": `inset(0 round ${bodyRadius} ${bodyRadius} 0 0)`,
    },
    isolation: { default: "isolate", "[data-pinned]": null },
    position: { default: null, "[data-pinned]": "sticky" },
    top: { default: null, '[data-pinned="top"]': "var(--data-grid-top-inset)" },
    zIndex: { default: null, "[data-pinned]": 3 },
  },
  tr: {
    "--data-grid-last-cell-border-width": {
      default: "0px",
      '[data-resize-buffer="row"]': "var(--data-grid-column-border-width)",
    },
    "--data-grid-line-width": {
      default: "var(--data-grid-row-border-width)",
      ':is([data-pinned="top"], :first-child:not([data-pinned]))': "0px",
      '[data-expanded-row]:not([data-pinned="top"])': "var(--data-grid-expanded-line-width)",
    },
    translate: {
      default: null,
      "[data-dragging]":
        "0 clamp(var(--drag-min, 0px), var(--drag-y, 0px) + var(--drag-scrolled, 0px), var(--drag-max, 0px))",
    },
    boxShadow: { default: null, "[data-moving]": tokens["--osechi-shadow-lg"] },
    zIndex: { default: null, "[data-moving]": 4 },
    "--data-grid-lower-line-width": {
      default: "0px",
      '[data-pinned="top"]': "var(--data-grid-row-border-width)",
      '[data-pinned="top"][data-expanded]': "var(--data-grid-expanded-line-width)",
    },
    "--data-grid-lower-radius": {
      default: "0px",
      '[data-pinned="bottom"]:last-child': bodyRadius,
    },
    "--data-grid-row-color": {
      default: "transparent",
      ":is([data-expanded], [data-expanded-row])": "var(--data-grid-expanded-color)",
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
      "[data-moving]": tokens["--osechi-color-surface-secondary"],
    },
    "--data-grid-upper-radius": {
      default: "0px",
      '[data-pinned="top"]:first-child': bodyRadius,
    },
    backgroundColor: { default: rowColor, "[data-pinned]": "transparent" },
    borderEndEndRadius: ringAtTheBottom,
    borderEndStartRadius: ringAtTheBottom,
    borderStartEndRadius: ringAtTheTop,
    borderStartStartRadius: ringAtTheTop,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    position: {
      default: null,
      ":is([data-moving], :focus-visible[data-over-pinned])": "relative",
    },
    scrollMarginBottom: "var(--data-grid-row-inset-bottom)",
    scrollMarginTop: "var(--data-grid-row-inset-top)",
    "::before": {
      borderRadius: "inherit",
      content: { default: null, ":focus-visible[data-over-pinned]": '""' },
      inset: 0,
      outlineColor: focusRing.color,
      outlineOffset: focusRing.inside,
      outlineStyle: { default: "none", ":focus-visible": "solid" },
      outlineWidth: focusRing.width,
      pointerEvents: "none",
      position: "absolute",
      zIndex: 3,
    },
    "::after": {
      backgroundColor: {
        default: "transparent",
        "[data-pinned]": tokens["--osechi-color-surface"],
      },
      backgroundImage: { default: null, "[data-pinned]": rowFill },
      borderBlockEndColor: "var(--data-grid-row-border-color)",
      borderBlockEndStyle: "solid",
      borderBlockEndWidth: "var(--data-grid-lower-line-width)",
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
    position: { default: "relative", "[data-pinned]": "sticky" },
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
    zIndex: 5,
  },
  td: {
    ...cellLook,
    borderInlineEndWidth: {
      ...lineAfterACell,
      ":last-child": "var(--data-grid-last-cell-border-width)",
    },
    backgroundColor: { default: "transparent", [pinnedCell]: tokens["--osechi-color-surface"] },
    backgroundImage: { default: null, [pinnedCell]: rowFill },
    borderBlockEndColor: "var(--data-grid-row-border-color)",
    borderBlockEndStyle: "solid",
    borderBlockEndWidth: "var(--data-grid-lower-line-width)",
    borderBlockStartColor: "var(--data-grid-row-border-color)",
    borderBlockStartStyle: "solid",
    borderBlockStartWidth: "var(--data-grid-line-width)",
    borderEndEndRadius: { default: null, ":last-child": "var(--data-grid-lower-radius)" },
    borderEndStartRadius: { default: null, ":first-child": "var(--data-grid-lower-radius)" },
    borderStartEndRadius: { default: null, ":last-child": "var(--data-grid-upper-radius)" },
    borderStartStartRadius: { default: null, ":first-child": "var(--data-grid-upper-radius)" },
    overflowWrap: "break-word",
    paddingBlock: "var(--data-grid-cell-padding-y)",
    position: {
      default: null,
      ':is([data-utility="select"], [data-utility="reorder"], [data-utility="expand"], [data-tree-cell])':
        "relative",
      "[data-pinned]": "sticky",
    },
    scrollMarginBottom: "var(--data-grid-row-inset-bottom)",
    scrollMarginTop: "var(--data-grid-row-inset-top)",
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
  expandIcon: { ...toggleLook, inset: 0, position: "absolute", width: "100%" },
  expandedRow: { paddingBlock: "0.375rem", whiteSpace: "normal" },
  treeIndent: {
    alignItems: "center",
    display: "flex",
    minWidth: 0,
    paddingInlineStart: "calc(var(--data-grid-depth) * var(--data-grid-tree-indent))",
  },
  treeGuide: {
    bottom: 0,
    insetInlineStart:
      "calc(var(--data-grid-cell-padding-x) + var(--data-grid-level) * var(--data-grid-tree-indent))",
    pointerEvents: "none",
    position: "absolute",
    top: "calc(-1 * var(--data-grid-line-width))",
    width: "var(--data-grid-tree-indent)",
    "::after": {
      backgroundColor: "var(--data-grid-border-color)",
      content: { default: '""', ':is([data-line="through"], [data-line="none"])': null },
      height: "0.0625rem",
      insetInlineEnd: 0,
      insetInlineStart: "50%",
      position: "absolute",
      top: "50%",
    },
    "::before": {
      backgroundColor: "var(--data-grid-border-color)",
      bottom: { default: 0, '[data-line="end"]': "50%" },
      content: { default: '""', '[data-line="none"]': null },
      insetInlineStart: "50%",
      position: "absolute",
      top: 0,
      width: "0.0625rem",
    },
  },
  treeToggle: {
    ...toggleLook,
    alignSelf: "stretch",
    flexShrink: 0,
    minHeight: "1.25rem",
    position: "relative",
    width: "var(--data-grid-tree-indent)",
    "::before": {
      backgroundColor: { default: null, "[data-joined]": "var(--data-grid-border-color)" },
      content: '""',
      height: { default: null, "[data-leaf]": "0.0625rem" },
      insetBlock: {
        default: "calc(-1 * var(--data-grid-cell-padding-y))",
        "[data-leaf]": "auto",
      },
      insetInline: { default: "-0.25rem", "[data-leaf]": 0 },
      position: "absolute",
    },
  },
  treeLabel: {
    flexBasis: 0,
    flexGrow: 1,
    flexShrink: 1,
    marginInlineStart: "0.25rem",
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "var(--data-grid-text-overflow)",
    whiteSpace: "var(--data-grid-white-space)",
  },
  emptyState: {
    backgroundColor: tokens["--osechi-color-surface"],
    color: tokens["--osechi-color-muted"],
    paddingBlock: "1.5rem",
    textAlign: "center",
    whiteSpace: "normal",
  },
});

export const gridLook: { readonly [Part in keyof typeof styles]: CompiledPart } = styles;
