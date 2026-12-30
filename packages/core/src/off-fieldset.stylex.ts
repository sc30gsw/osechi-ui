import * as stylex from "@stylexjs/stylex";

export const offFieldset = stylex.defineConsts({
  inside:
    ":is(fieldset:disabled > :not(legend:first-of-type), fieldset:disabled > :not(legend:first-of-type) *)",
});
