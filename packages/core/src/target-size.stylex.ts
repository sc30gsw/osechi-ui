import * as stylex from "@stylexjs/stylex";

export const targetSize = stylex.defineConsts({
  minimum: "1.5rem",
  finger: "2.5rem",
});

export const finger = stylex.defineConsts({ media: "@media (pointer: coarse)" });
