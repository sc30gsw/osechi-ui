import type { CompiledPart } from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const canHover = "@media (hover: hover)";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      ":active": tokens["--osechi-color-fill"],
      ":hover": { default: null, [canHover]: tokens["--osechi-color-fill"] },
    },
    borderRadius: tokens["--osechi-radius-lg"],
    borderWidth: 0,
    color: tokens["--osechi-color-text"],
    cursor: tokens["--osechi-cursor-type"],
    display: "inline-flex",
    flexShrink: 0,
    font: "inherit",
    fontSize: "var(--data-grid-toolbar-font-size)",
    height: "var(--data-grid-toolbar-control-height)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    paddingBlock: 0,
    paddingInline: "0.375rem",
    textDecorationLine: "underline",
    textUnderlineOffset: "0.125rem",
    touchAction: "manipulation",
    whiteSpace: "nowrap",
  },
});

export const textButtonLook: { readonly [Part in keyof typeof styles]: CompiledPart } = styles;
