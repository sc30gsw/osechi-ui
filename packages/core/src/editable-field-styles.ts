import * as stylex from "@stylexjs/stylex";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import type { CompiledPart } from "#/src/part-sources.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

export const fieldStyles: { readonly root: CompiledPart } = stylex.create({
  root: {
    "--input-padding-y": "0.125rem",
    appearance: "none",
    backgroundColor: "transparent",
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-sm"]})`,
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: {
      default: "inherit",
      "::placeholder": `color-mix(in oklab, ${tokens["--osechi-color-text"]} 75%, transparent)`,
    },
    display: {
      default: null,
      ":is(textarea)": "block",
    },
    fieldSizing: {
      default: "content",
      ":is(textarea)": "fixed",
    },
    font: "inherit",
    margin: 0,
    maxWidth: "100%",
    minHeight: targetSize.minimum,
    minWidth: "3.75rem",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    overflow: {
      default: null,
      "[data-no-overflow]": "hidden",
    },
    paddingBlock: "var(--input-padding-y)",
    paddingInline: "0.375rem",
    resize: {
      default: null,
      "[data-autosize]": "none",
    },
    textAlign: "inherit",
    width: {
      default: null,
      ":is(textarea)": "100%",
    },
  },
});
