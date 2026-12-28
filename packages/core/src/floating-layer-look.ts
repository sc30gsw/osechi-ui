import * as stylex from "@stylexjs/stylex";

export const floatingLayerLook = stylex.create({
  root: {
    "--layer-start-opacity": "initial",
    "--layer-start-transform": "initial",
    opacity: {
      default: "var(--layer-in-opacity, 1)",
      "[data-ending-style]": "var(--layer-out-opacity, 1)",
      "[data-starting-style]:not([data-ending-style])":
        "var(--layer-start-opacity, var(--layer-from-opacity, 1))",
    },
    transform: {
      default: "var(--layer-in-transform, none)",
      "[data-ending-style]": "var(--layer-out-transform, none)",
      "[data-starting-style]:not([data-ending-style])":
        "var(--layer-start-transform, var(--layer-from-transform, none))",
    },
    transformOrigin: {
      default: "var(--layer-in-transform-origin, center)",
      "[data-starting-style]": "var(--layer-from-transform-origin, center)",
      "[data-ending-style]": "var(--layer-out-transform-origin, center)",
    },
    transitionDelay: {
      default: "var(--layer-enter-delay, 0ms)",
      "[data-ending-style]": "var(--layer-exit-delay, 0ms)",
    },
    transitionDuration: {
      default: "var(--layer-enter-duration, 0ms)",
      "[data-ending-style]": "var(--layer-exit-duration, 0ms)",
    },
    transitionProperty: "var(--layer-transition-property, none)",
    transitionTimingFunction: "var(--layer-timing-function, ease)",
  },
});
