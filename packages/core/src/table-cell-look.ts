import * as stylex from "@stylexjs/stylex";
import { tableLines } from "#/src/table-lines.stylex.ts";

export const tableCellLook = stylex.create({
  root: {
    borderEndEndRadius: { default: 0, ":last-child": "var(--table-heading-bottom-radius, 0)" },
    borderEndStartRadius: { default: 0, ":first-child": "var(--table-heading-bottom-radius, 0)" },
    borderStartEndRadius: { default: 0, ":last-child": "var(--table-heading-top-radius, 0)" },
    borderStartStartRadius: { default: 0, ":first-child": "var(--table-heading-top-radius, 0)" },
    borderTopColor: "var(--table-border-color)",
    borderTopStyle: "solid",
    borderTopWidth: "var(--table-row-border-width, 0px)",
    boxSizing: "border-box",
    paddingBlock: "var(--table-vertical-spacing, var(--table-section-vertical-spacing, 0.75rem))",
    paddingInline: "var(--table-horizontal-spacing)",
    position: "relative",
    "::before": {
      borderInlineColor: "var(--table-border-color)",
      borderInlineEndWidth: { default: 0, [`:is(${tableLines.toTheColumnAfter})`]: "0.0625rem" },
      borderInlineStartWidth: {
        default: 0,
        [`:is(${tableLines.fromTheColumnBefore})`]: "0.0625rem",
      },
      borderInlineStyle: "solid",
      content: { default: null, [`:is(${tableLines.bordered})`]: '""' },
      insetBlock: 0,
      insetInlineEnd: 0,
      insetInlineStart: "-0.0625rem",
      pointerEvents: "none",
      position: "absolute",
    },
  },
});
