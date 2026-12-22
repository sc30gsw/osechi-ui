import * as stylex from "@stylexjs/stylex";

export const focusRing = stylex.defineConsts({
  color: "var(--osechi-color-primary-6)",
  width: "0.125rem",
  outside: "0.125rem",
  flush: "0",
  inside: "calc(-1 * 0.125rem)",
});
