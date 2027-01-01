import * as stylex from "@stylexjs/stylex";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const vertical = '[data-orientation="vertical"]';
const inAnOffFieldset =
  ":is(fieldset:disabled > :not(legend:first-of-type), fieldset:disabled > :not(legend:first-of-type) *)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const forcedColors = "@media (forced-colors: active)";

const thickness = `max(var(--slider-size), var(--slider-thumb-size), ${targetSize.minimum})`;
const halfOf = (length: string) => `calc(${length} / -2)`;

export const isInAnOffFieldset = (element: Element) => element.matches(inAnOffFieldset);

export const sliderLook = stylex.create({
  root: {
    "--slider-color": "var(--osechic-shade-filled)",
    "--slider-contrast-color": "var(--osechic-shade-contrast)",
    "--slider-fill": { default: "var(--slider-color)", [forcedColors]: "Highlight" },
    "--slider-inset": "calc(var(--slider-thumb-length) / 2 - 0.125rem)",
    "--slider-pill-bg": {
      default: "var(--slider-contrast-color)",
      '[data-variant="filled"]': "var(--slider-color)",
      '[data-variant="white"]': "white",
    },
    "--slider-pill-color": {
      default: "var(--slider-color)",
      '[data-variant="filled"]': "var(--slider-contrast-color)",
      '[data-variant="white"]': "black",
    },
    "--slider-radius": tokens["--osechi-radius-xl"],
    "--slider-rest": {
      default: `var(--osechi-color-track, ${tokens["--osechi-color-default"]})`,
      [forcedColors]: "Canvas",
    },
    "--slider-ring": {
      default: "var(--slider-color)",
      '[data-variant="filled"]': "var(--slider-contrast-color)",
      '[data-variant="white"]': "transparent",
    },
    "--slider-size": {
      default: "1.25rem",
      '[data-size="xs"]': "0.75rem",
      '[data-size="sm"]': "1rem",
      '[data-size="lg"]': "1.5rem",
      '[data-size="xl"]': "1.75rem",
    },
    "--slider-thumb-length": "calc(var(--slider-thumb-size) * 1.4)",
    "--slider-thumb-size": "var(--slider-size)",
    boxSizing: "border-box",
    display: "flex",
    height: { default: "auto", [vertical]: "12.5rem" },
    outlineStyle: "none",
    paddingBlock: { default: 0, [vertical]: "var(--slider-inset)" },
    paddingInline: { default: "var(--slider-inset)", [vertical]: 0 },
    width: { default: "auto", [vertical]: thickness },
  },
  trackContainer: {
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    cursor: {
      default: tokens["--osechi-cursor-type"],
      "[data-disabled]": "not-allowed",
      [inAnOffFieldset]: "not-allowed",
    },
    display: "flex",
    flexDirection: { default: "row", [vertical]: "column" },
    flexGrow: 1,
    height: { default: thickness, [vertical]: "auto" },
    minWidth: 0,
    opacity: {
      default: 1,
      "[data-disabled]": statuses.disabledOpacity,
      [inAnOffFieldset]: statuses.disabledOpacity,
    },
    touchAction: { default: "none", "[data-disabled]": "auto", [inAnOffFieldset]: "auto" },
    userSelect: "none",
  },
  track: {
    flexGrow: 1,
    height: { default: "var(--slider-size)", [vertical]: "auto" },
    position: "relative",
    width: { default: "auto", [vertical]: "var(--slider-size)" },
    "::before": {
      backgroundColor: {
        default: "var(--slider-rest)",
        "[data-inverted]": "var(--slider-fill)",
      },
      borderColor: "transparent",
      borderRadius: "var(--slider-radius)",
      borderStyle: "solid",
      borderWidth: { default: 0, [forcedColors]: "0.0625rem" },
      boxSizing: "border-box",
      content: '""',
      insetBlock: { default: 0, [vertical]: "calc(var(--slider-inset) * -1)" },
      insetInline: { default: "calc(var(--slider-inset) * -1)", [vertical]: 0 },
      position: "absolute",
    },
  },
  bar: {
    backgroundColor: {
      default: "var(--slider-fill)",
      "[data-inverted]": "var(--slider-rest)",
    },
    borderRadius: "var(--slider-radius)",
    bottom: { default: 0, [vertical]: "var(--slider-bar-offset)" },
    height: { default: "auto", [vertical]: "var(--slider-bar-width)" },
    insetInlineStart: { default: "var(--slider-bar-offset)", [vertical]: 0 },
    position: "absolute",
    top: { default: 0, [vertical]: "auto" },
    width: { default: "var(--slider-bar-width)", [vertical]: "100%" },
  },
  thumb: {
    alignItems: "center",
    backgroundColor: { default: "var(--slider-ring)", [forcedColors]: "Canvas" },
    borderRadius: "var(--slider-radius)",
    bottom: { default: "auto", [vertical]: "var(--slider-thumb-offset)" },
    color: { default: "var(--slider-pill-color)", [forcedColors]: "Canvas" },
    cursor: {
      default: "grab",
      [`[data-dragging]:not([data-disabled]):not(${inAnOffFieldset})`]: "grabbing",
      "[data-disabled]": "not-allowed",
      [inAnOffFieldset]: "not-allowed",
    },
    display: "flex",
    height: { default: "var(--slider-thumb-size)", [vertical]: "var(--slider-thumb-length)" },
    insetInlineStart: { default: "var(--slider-thumb-offset)", [vertical]: "50%" },
    isolation: "isolate",
    justifyContent: "center",
    marginBlockEnd: { default: 0, [vertical]: halfOf("var(--slider-thumb-length)") },
    marginBlockStart: { default: halfOf("var(--slider-thumb-size)"), [vertical]: 0 },
    marginInlineStart: {
      default: halfOf("var(--slider-thumb-length)"),
      [vertical]: halfOf("var(--slider-thumb-size)"),
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    position: "absolute",
    top: { default: "50%", [vertical]: "auto" },
    visibility: { default: "visible", [inAnOffFieldset]: "hidden" },
    width: { default: "var(--slider-thumb-length)", [vertical]: "var(--slider-thumb-size)" },
    "::before": {
      backgroundColor: { default: "var(--slider-pill-bg)", [forcedColors]: "CanvasText" },
      borderRadius: "max(0rem, var(--slider-radius) - 0.125rem)",
      boxShadow: tokens["--osechi-shadow-xs"],
      content: '""',
      inset: "0.125rem",
      position: "absolute",
      transform: {
        default: "none",
        "[data-dragging]": { default: "scale(0.9)", [reducedMotion]: "none" },
      },
      transitionDuration: tokens["--osechi-duration-normal"],
      transitionProperty: { default: "transform", [reducedMotion]: "none" },
      transitionTimingFunction: tokens["--osechi-ease-out"],
      visibility: "visible",
      zIndex: -1,
    },
  },
  label: {
    backgroundColor: tokens["--osechi-color-tooltip"],
    borderRadius: tokens["--osechi-radius-xl"],
    bottom: {
      default: `calc(100% + ${tokens["--osechi-spacing-xs"]})`,
      [vertical]: "auto",
    },
    boxShadow: tokens["--osechi-shadow-md"],
    boxSizing: "border-box",
    color: tokens["--osechi-color-tooltip-foreground"],
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-xs"],
    insetInlineStart: {
      default: "auto",
      [vertical]: `calc(100% + ${tokens["--osechi-spacing-xs"]})`,
    },
    lineHeight: tokens["--osechi-line-height-xs"],
    padding: tokens["--osechi-spacing-xs"],
    pointerEvents: "none",
    position: "absolute",
    whiteSpace: "nowrap",
  },
  markWrapper: {
    alignItems: "center",
    bottom: { default: 0, [vertical]: "var(--mark-offset)" },
    display: "flex",
    height: { default: "auto", [vertical]: 0 },
    insetInlineStart: { default: "var(--mark-offset)", [vertical]: 0 },
    justifyContent: "center",
    pointerEvents: "none",
    position: "absolute",
    top: { default: 0, [vertical]: "auto" },
    width: { default: 0, [vertical]: "100%" },
  },
  mark: {
    "--slider-dot": {
      default: `color-mix(in oklab, ${tokens["--osechi-color-muted"]} 25%, transparent)`,
      "[data-filled]": "color-mix(in oklab, var(--slider-contrast-color) 25%, transparent)",
    },
    "--slider-forced-dot": { default: "CanvasText", "[data-filled]": "HighlightText" },
    backgroundColor: { default: "var(--slider-dot)", [forcedColors]: "var(--slider-forced-dot)" },
    borderRadius: "50%",
    flexShrink: 0,
    height: "0.1875rem",
    width: "0.1875rem",
  },
  markLabel: {
    color: {
      default: tokens["--osechi-color-muted"],
      "[data-filled]": tokens["--osechi-color-text"],
    },
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-xs"],
    fontVariantNumeric: "tabular-nums",
    insetInlineStart: { default: "auto", [vertical]: "calc(100% + 0.25rem)" },
    lineHeight: tokens["--osechi-line-height-xs"],
    position: "absolute",
    top: { default: "calc(100% + 0.25rem)", [vertical]: "auto" },
    transitionDuration: "200ms",
    transitionProperty: { default: "color", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    whiteSpace: "nowrap",
  },
});
