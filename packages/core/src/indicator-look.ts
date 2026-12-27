import * as stylex from "@stylexjs/stylex";
import { inlineControlLengths } from "#/src/inline-control.stylex.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

export const indicatorLook = stylex.create({
  root: {
    borderStyle: "solid",
    borderWidth: inlineControlLengths.border,
    boxSizing: "border-box",
    flexShrink: 0,
    opacity: {
      default: null,
      "[data-disabled]": statuses.disabledOpacity,
    },
    position: "relative",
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
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
});
