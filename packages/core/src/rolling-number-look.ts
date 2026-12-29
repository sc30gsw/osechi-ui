import * as stylex from "@stylexjs/stylex";

const slot = {
  display: "inline-block",
  height: "1em",
  lineHeight: 1,
  opacity: { default: null, "[data-empty]": 0 },
  overflow: "hidden",
  pointerEvents: "none",
  position: "relative",
  transitionDuration: "var(--rn-duration)",
  transitionTimingFunction: "var(--rn-timing-function)",
  userSelect: "none",
  verticalAlign: "top",
  zIndex: 2,
} as const;

export const rollingNumberLook = stylex.create({ digit: slot, char: slot });
