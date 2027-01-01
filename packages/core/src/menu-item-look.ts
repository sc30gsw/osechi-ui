import * as stylex from "@stylexjs/stylex";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { shrinks, statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const enabled = ":not([data-disabled])";
const mouse = "@media (hover: hover)";
const finger = "@media (pointer: coarse)";
const stillness = "@media (prefers-reduced-motion: reduce)";
const filled = '[data-variant="filled"]';
const tinted = '[data-variant="subtle"][data-with-color]';

export const menuItemLook = stylex.create({
  root: {
    "--menu-item-color": {
      default: tokens["--osechi-color-text"],
      [tinted]: variantColors.color,
      [`${filled}[data-with-color]`]: "var(--osechic-shade-9)",
    },
    "--menu-item-description-color": {
      default: tokens["--osechi-color-muted"],
      [`${enabled}:hover`]: { default: null, [mouse]: "var(--menu-item-hover-color)" },
      [`${enabled}:focus`]: "var(--menu-item-hover-color)",
      [`${enabled}:active`]: "var(--menu-item-hover-color)",
    },
    "--menu-item-resting-indicator-color": {
      default: tokens["--osechi-color-muted"],
      "[data-with-color]": "var(--menu-item-color)",
    },
    "--menu-item-indicator-color": {
      default: "var(--menu-item-resting-indicator-color)",
      [`${enabled}:hover`]: { default: null, [mouse]: "var(--menu-item-hover-color)" },
      [`${enabled}:focus`]: "var(--menu-item-hover-color)",
      [`${enabled}:active`]: "var(--menu-item-hover-color)",
    },
    "--menu-item-hover": {
      default: tokens["--osechi-color-default"],
      [tinted]: variantColors.hover,
      [filled]: variantColors.background,
    },
    "--menu-item-hover-color": {
      default: tokens["--osechi-color-text"],
      [tinted]: variantColors.color,
      [filled]: variantColors.color,
    },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      [`${enabled}:hover`]: { default: null, [mouse]: "var(--menu-item-hover)" },
      [`${enabled}:focus`]: "var(--menu-item-hover)",
      [`${enabled}:active`]: "var(--menu-item-hover)",
    },
    borderRadius: tokens["--osechi-radius-2xl"],
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: {
      default: "var(--menu-item-color)",
      [`${enabled}:hover`]: { default: null, [mouse]: "var(--menu-item-hover-color)" },
      [`${enabled}:focus`]: "var(--menu-item-hover-color)",
      [`${enabled}:active`]: "var(--menu-item-hover-color)",
    },
    cursor: { default: tokens["--osechi-cursor-type"], "[data-disabled]": "not-allowed" },
    display: "flex",
    font: "inherit",
    fontSize: tokens["--osechi-font-size-sm"],
    gap: "0.75rem",
    lineHeight: 1.43,
    marginTop: { default: 0, ":not(:first-child)": "0.125rem" },
    minHeight: { default: "2.25rem", [finger]: "2.5rem" },
    opacity: { default: null, "[data-disabled]": statuses.disabledOpacity },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    overflowWrap: "break-word",
    paddingBlock: "0.375rem",
    paddingInline: "0.625rem",
    textAlign: "start",
    textDecoration: "none",
    touchAction: "manipulation",
    transform: { default: null, [`${enabled}:active`]: shrinks.to98 },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: "250ms",
    transitionProperty: { default: "transform", [stillness]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: "none",
    width: "100%",
  },
  label: { flexGrow: 1, minWidth: 0 },
  indicator: {
    alignItems: "center",
    backgroundColor: "transparent",
    color: "var(--menu-item-indicator-color)",
    display: "flex",
    flexShrink: 0,
    height: "1rem",
    justifyContent: "center",
    marginInlineEnd: "-0.5rem",
    marginInlineStart: "-0.125rem",
    opacity: { default: 0, "[data-checked]": 1 },
    transform: { default: "scale(0.7)", "[data-checked]": "none" },
    transitionDuration: "250ms",
    transitionProperty: { default: "opacity, transform", [stillness]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: "1rem",
  },
  section: { alignItems: "center", display: "flex", flexShrink: 0, justifyContent: "center" },
});
