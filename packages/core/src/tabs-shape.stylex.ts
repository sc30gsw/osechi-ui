import * as stylex from "@stylexjs/stylex";

export const tabsRadius = stylex.defineConsts({
  pill: "var(--tabs-radius, var(--osechi-radius-default, var(--osechi-radius-3xl)))",
});

export const tabsLengths = stylex.defineConsts({
  line: "0.125rem",
  edge: "1px",
  pillsPadding: "0.25rem",
});
