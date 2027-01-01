import * as stylex from "@stylexjs/stylex";

export const rangeColors = stylex.defineConsts({
  between:
    "var(--osechic-in-dark, var(--osechi-color-primary-1)) var(--osechic-in-light, oklch(from var(--osechi-color-primary-6) 0.32 min(c, 0.08) h))",
});
