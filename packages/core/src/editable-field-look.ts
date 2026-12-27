import * as stylex from "@stylexjs/stylex";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

export const editableFieldLook = stylex.create({
  root: {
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
    paddingInline: "0.375rem",
    textAlign: "inherit",
  },
});
