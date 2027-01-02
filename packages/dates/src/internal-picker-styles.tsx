import type { CompiledPart } from "@osechi/core/authoring";
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { QuartersListPart } from "#/src/internal-carrier-contexts.tsx";
import type { PickerPresetPart } from "#/src/internal-picker-settings.ts";

const styles = stylex.create({
  root: {},
  box: {
    "--preset-font-size": {
      default: "calc(var(--picker-control-size, 2.25rem) * 7 / 18 - 0.125rem)",
      '[data-size="xs"]': `calc(${tokens["--osechi-font-size-xs"]} - 0.125rem)`,
      '[data-size="sm"]': `calc(${tokens["--osechi-font-size-sm"]} - 0.125rem)`,
      '[data-size="md"]': `calc(${tokens["--osechi-font-size-md"]} - 0.125rem)`,
      '[data-size="lg"]': `calc(${tokens["--osechi-font-size-lg"]} - 0.125rem)`,
      '[data-size="xl"]': `calc(${tokens["--osechi-font-size-xl"]} - 0.125rem)`,
    },
    display: "flex",
    fontSize: "var(--preset-font-size)",
  },
  presetsList: {
    borderInlineEndColor: tokens["--osechi-color-border"],
    borderInlineEndStyle: "solid",
    borderInlineEndWidth: "0.0625rem",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    marginInlineEnd: "0.5em",
    paddingInlineEnd: "0.5em",
  },
  presetButton: {
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      ":hover": { default: null, "@media (hover: hover)": tokens["--osechi-color-default"] },
      ":active": tokens["--osechi-color-default"],
    },
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-2xl"]})`,
    borderStyle: "none",
    borderWidth: 0,
    color: tokens["--osechi-color-text"],
    cursor: "pointer",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "inherit",
    lineHeight: 1.5,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    paddingBlock: "0.52em",
    paddingInline: "0.8em",
    textAlign: "start",
    touchAction: "manipulation",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "background-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    whiteSpace: "nowrap",
  },
  quartersList: {
    borderCollapse: "collapse",
    borderWidth: 0,
    width: { default: null, "[data-full-width]": "100%" },
  },
  quartersListRow: {},
  quartersListCell: {
    padding: { default: 0, "[data-with-spacing]": "0.03125rem" },
  },
  quartersListControl: {
    "--dpc-width": "calc(var(--dpc-size) * 7 / 4 + 0.0703125rem)",
  },
});

export const pickerStyles: {
  readonly [Part in "root" | "box" | PickerPresetPart | QuartersListPart]: CompiledPart;
} = styles;
