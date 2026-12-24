import * as stylex from "@stylexjs/stylex";

export const checkboxSizes = stylex.defineConsts({
  xs: "0.875rem",
  sm: "1rem",
  md: "1.25rem",
  lg: "1.5rem",
  xl: "1.875rem",
});

export const checkboxLengths = stylex.defineConsts({
  border: "1px",
  errorBorder: "2px",
  gap: "0.75rem",
  iconInset: "20%",
});

export const checkboxMotion = stylex.defineConsts({
  duration: "200ms",
  iconDuration: "100ms",
});
