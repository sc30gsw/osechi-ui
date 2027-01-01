import * as stylex from "@stylexjs/stylex";

export const rangeColors = stylex.defineConsts({
  between:
    "var(--osechic-in-dark, var(--osechi-color-primary-1)) var(--osechic-in-light, color-mix(in oklab, var(--osechi-color-primary-6) 30%, transparent))",
  weekend:
    "var(--osechic-in-dark, var(--osechi-color-red-9)) var(--osechic-in-light, var(--osechi-color-red-8))",
});
