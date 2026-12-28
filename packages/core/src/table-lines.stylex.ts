import * as stylex from "@stylexjs/stylex";

export const tableLines = stylex.defineConsts({
  bordered: "[data-with-column-border]",
  betweenHeadings: "thead > tr > :not([data-with-column-border]):not(:first-child)",
  fromTheColumnBefore: "[data-with-column-border]:not(:first-child)",
  toTheColumnAfter: "[data-with-column-border][rowspan]:not(:last-child)",
});
