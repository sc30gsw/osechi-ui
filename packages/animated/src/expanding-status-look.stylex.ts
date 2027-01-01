import * as stylex from "@stylexjs/stylex";

export const expandingStatusLook = stylex.defineConsts({
  cardRadius:
    "var(--expanding-status-radius, var(--osechi-radius-default, min(2rem, var(--osechi-radius-3xl))))",
});
