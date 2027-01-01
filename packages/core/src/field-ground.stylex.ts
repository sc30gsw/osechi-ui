import * as stylex from "@stylexjs/stylex";

export const fieldGround = stylex.defineConsts({
  color:
    "color-mix(in oklch, var(--osechi-color-default) var(--osechi-field-fill, 0%), var(--osechi-color-surface))",
  shadow: "var(--osechi-field-shadow, var(--osechi-shadow-xs))",
});

export const fieldOnASurface = stylex.defineConsts({
  fill: "50%",
  line: "inset 0 0 0 0.0625rem color-mix(in oklab, var(--osechi-color-text) 15%, var(--osechi-color-surface))",
});
