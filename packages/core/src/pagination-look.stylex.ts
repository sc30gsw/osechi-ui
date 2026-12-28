import * as stylex from "@stylexjs/stylex";

export const paginationLook = stylex.defineConsts({
  activeBackground: "var(--pagination-active-bg, var(--osechi-color-default))",
  activePressed: "var(--pagination-active-bg, var(--osechi-color-default-hover))",
  controlSize: "var(--pagination-control-size)",
  fontSize: "var(--pagination-control-fz)",
  fingerSize: "2.75rem",
  iconSize: "calc(var(--pagination-control-size) / 1.8)",
  onATouchScreen: "@media (pointer: coarse)",
  whileNarrow: "@container osechi-pagination (width <= 400px)",
});
