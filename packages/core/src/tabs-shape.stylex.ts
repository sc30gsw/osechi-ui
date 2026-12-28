import * as stylex from "@stylexjs/stylex";

export const tabsRadius = stylex.defineConsts({
  pill: "var(--tabs-radius, var(--osechi-radius-default, var(--osechi-radius-3xl)))",
  corner: "var(--tabs-radius, var(--osechi-radius-default, var(--osechi-radius-lg)))",
  card: "var(--tabs-radius, var(--osechi-radius-default, var(--osechi-radius-xl)))",
  firstCorner: "var(--tabs-first-corner)",
  lastCorner: "var(--tabs-last-corner)",
});

export const tabsLengths = stylex.defineConsts({
  line: "0.125rem",
  insetLine: "0.1875rem",
  edge: "0.0625rem",
  pillsPadding: "0.25rem",
});
