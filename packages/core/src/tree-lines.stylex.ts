import * as stylex from "@stylexjs/stylex";

const row = "2.25rem";
const edge = "0.5rem";
const offset = "var(--tree-level-offset, var(--osechi-spacing-lg))";
const start = `calc(${edge} + ${offset} * (var(--tree-level, 1) - 1))`;

export const treeLines = stylex.defineConsts({
  row,
  edge,
  middle: `calc(${row} / 2)`,
  start,
  reach: `calc(${offset} / 2)`,
  column: `calc(${start} - ${offset} / 2)`,
});
