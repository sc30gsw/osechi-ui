import * as stylex from "@stylexjs/stylex";

const grey =
  "color-mix(in oklab, var(--osechi-color-fill) var(--osechi-field-fill, 0%), transparent)";

export const fieldGround = stylex.defineConsts({
  grey: `linear-gradient(${grey}, ${grey})`,
  shadow: "var(--osechi-field-shadow, var(--osechi-shadow-xs))",
});
