import * as stylex from "@stylexjs/stylex";

export const fieldGround = stylex.defineConsts({
  color:
    "var(--osechi-color-surface-input, color-mix(in oklch, var(--osechi-color-default) var(--osechi-field-fill, 0%), var(--osechi-color-surface)))",
  shadow: "var(--osechi-field-shadow, var(--osechi-shadow-xs))",
  shadowOnGrey: "var(--osechi-surface-input-shadow, none)",
});

export const fieldOnASurface = stylex.defineConsts({
  fill: "50%",
  edge: "inset",
  grey: "0%",
  onGrey: "100%",
});
