import * as stylex from "@stylexjs/stylex";

export const tabsRadius = stylex.defineConsts({
  pill: "var(--tabs-radius, var(--osechi-radius-default, var(--osechi-radius-3xl)))",
  corner: "var(--tabs-radius, var(--osechi-radius-default, var(--osechi-radius-lg)))",
});

export const tabsLengths = stylex.defineConsts({
  line: "0.125rem",
  edge: "0.0625rem",
  pillsPadding: "0.25rem",
});
