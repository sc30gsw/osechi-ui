import * as stylex from "@stylexjs/stylex";

export const progressShape = stylex.defineConsts({
  radius: "var(--progress-radius, var(--osechi-radius-default, calc(var(--progress-size) / 2)))",
});
