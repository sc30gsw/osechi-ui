import * as stylex from "@stylexjs/stylex";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { inlineControlLengths, inlineControlMotion } from "#/src/inline-control.stylex.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const checked = {
  any: "[data-checked]",
  light: '[data-checked][data-variant="light"]',
  outline: '[data-checked][data-variant="outline"]',
} as const;

const iconInTheBox = {
  alignItems: "center",
  display: "flex",
  justifyContent: "center",
  pointerEvents: "none",
  position: "absolute",
  transitionDuration: inlineControlMotion.iconDuration,
  transitionProperty: {
    default: "opacity, transform",
    "@media (prefers-reduced-motion: reduce)": "none",
  },
  transitionTimingFunction: tokens["--osechi-ease-out"],
} as const;

export const indicatorLook = stylex.create({
  root: {
    backgroundColor: {
      default: tokens["--osechi-color-body"],
      [checked.any]: variantColors.background,
    },
    borderColor: {
      default: tokens["--osechi-color-border"],
      [checked.any]: variantColors.background,
      [checked.light]: "transparent",
      [checked.outline]: variantColors.border,
    },
    borderStyle: "solid",
    borderWidth: inlineControlLengths.border,
    boxSizing: "border-box",
    flexShrink: 0,
    opacity: {
      default: null,
      "[data-disabled]": statuses.disabledOpacity,
    },
    position: "relative",
    transitionDuration: inlineControlMotion.duration,
    transitionProperty: {
      default: "background-color, border-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
  icon: iconInTheBox,
});

export const inlineControlLook = stylex.create({
  icon: iconInTheBox,
  labelWrapper: {
    display: "flex",
    flexDirection: "column",
    fontFamily: tokens["--osechi-font-family"],
    minWidth: 0,
    rowGap: "0.25rem",
  },
  label: {
    color: tokens["--osechi-color-text"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    overflowWrap: "break-word",
    userSelect: "none",
  },
});

export const inlineCardLook = stylex.create({
  root: {
    "--card-radius": `var(${defaultRadius.property}, ${tokens["--osechi-radius-md"]})`,
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: "transparent",
    borderColor: tokens["--osechi-color-border"],
    borderRadius: "var(--card-radius)",
    borderStyle: { default: "none", "[data-with-border]": "solid" },
    borderWidth: inlineControlLengths.border,
    boxSizing: "border-box",
    color: "inherit",
    cursor: { default: tokens["--osechi-cursor-type"], ":disabled": "not-allowed" },
    display: "block",
    font: "inherit",
    opacity: { default: null, ":disabled": statuses.disabledOpacity },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: 0,
    textAlign: "start",
    touchAction: "manipulation",
    width: "100%",
  },
});
