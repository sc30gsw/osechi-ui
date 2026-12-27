import * as stylex from "@stylexjs/stylex";

export const paginationLook = stylex.defineConsts({
  controlSize: "var(--pagination-control-size)",
  fontSize: "var(--pagination-control-fz)",
  iconSize: "calc(var(--pagination-control-size) / 1.8)",
  whileNarrow: "@container osechi-pagination (width <= 400px)",
});
