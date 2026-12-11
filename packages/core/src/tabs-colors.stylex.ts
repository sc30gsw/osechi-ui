import * as stylex from "@stylexjs/stylex";

export const tabsColors = stylex.defineConsts({
  line: "var(--tabs-color, var(--osechi-color-primary-6))",
  pill: "var(--tabs-color, var(--osechi-color-segment))",
  pillText: "var(--tabs-text-color, var(--osechi-color-segment-foreground))",
});
