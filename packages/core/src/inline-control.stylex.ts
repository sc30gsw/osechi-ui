import * as stylex from "@stylexjs/stylex";

export const inlineControlLengths = stylex.defineConsts({
  border: "0.0625rem",
  gap: "0.75rem",
});

export const inlineControlSizes = stylex.defineConsts({
  xs: "0.875rem",
  sm: "1rem",
  md: "1.25rem",
  lg: "1.5rem",
  xl: "1.875rem",
});

export const inlineControlMotion = stylex.defineConsts({
  duration: "200ms",
  iconDuration: "100ms",
  lineDuration: "150ms",
  pressDuration: "300ms",
  pressedTransform: "scale(0.95)",
});
