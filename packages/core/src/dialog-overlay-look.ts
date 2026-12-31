import * as stylex from "@stylexjs/stylex";
import { tokens } from "#/src/tokens.stylex.ts";

export const dialogOverlayLook = stylex.create({
  root: {
    "--overlay-color": tokens["--osechi-color-backdrop"],
    "--overlay-opacity": "1",
    "--overlay-z-index": {
      default: null,
      "[data-fixed]": "var(--mb-z-index)",
    },
    height: "100%",
    margin: 0,
    overflow: "clip",
    padding: 0,
    pointerEvents: "auto",
    transitionDelay: {
      default: "var(--layer-enter-delay, 0ms)",
      "[data-ending-style]": "var(--layer-exit-delay, 0ms)",
    },
    transitionDuration: {
      default: "var(--layer-enter-duration, 0ms)",
      "[data-ending-style]": "var(--layer-exit-duration, 0ms)",
    },
    transitionTimingFunction: "var(--layer-timing-function, ease)",
    width: "100%",
  },
});
