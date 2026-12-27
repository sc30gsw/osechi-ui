import * as stylex from "@stylexjs/stylex";
import { inlineControlLengths, inlineControlMotion } from "#/src/inline-control.stylex.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const checked = {
  any: "[data-checked]",
  light: '[data-checked][data-variant="light"]',
  outline: '[data-checked][data-variant="outline"]',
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
  icon: {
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
  },
});
