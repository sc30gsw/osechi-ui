import * as stylex from "@stylexjs/stylex";

export const targetSize = stylex.defineConsts({
  minimum: "1.5rem",
  finger: "2.5rem",
});

export const fingerRoom = stylex.defineConsts({
  property: "--osechic-finger-room",
  given: '""',
});

export const finger = stylex.defineConsts({ media: "@media (pointer: coarse)" });
