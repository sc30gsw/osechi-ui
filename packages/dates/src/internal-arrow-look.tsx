import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { primaryColors } from "@osechi/core/authoring/primary-colors.stylex";
import { shrinks, statuses } from "@osechi/core/authoring/statuses.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const arrow = {
  WebkitTapHighlightColor: "transparent",
  WebkitUserSelect: "none",
  alignItems: "center",
  appearance: "none",
  backgroundColor: {
    default: "transparent",
    ":hover:not(:disabled, [data-disabled])": {
      default: null,
      "@media (hover: hover)": tokens["--osechi-color-default"],
    },
    ":active:not(:disabled, [data-disabled])": tokens["--osechi-color-default"],
  },
  borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-2xl"]})`,
  borderStyle: "none",
  borderWidth: 0,
  boxSizing: "border-box",
  color: primaryColors["9"],
  cursor: {
    default: tokens["--osechi-cursor-type"],
    ":disabled": "not-allowed",
    "[data-disabled]": "not-allowed",
  },
  display: "flex",
  flexShrink: 0,
  fontFamily: tokens["--osechi-font-family"],
  justifyContent: "center",
  opacity: {
    default: null,
    ":disabled": statuses.disabledOpacity,
    "[data-disabled]": statuses.disabledOpacity,
  },
  outlineColor: focusRing.color,
  outlineOffset: focusRing.outside,
  outlineStyle: { default: "none", ":focus-visible": "solid" },
  outlineWidth: focusRing.width,
  padding: 0,
  touchAction: "manipulation",
  transform: { default: null, ":active:not(:disabled, [data-disabled])": shrinks.to95 },
  "--osechic-press-x": "50%",
  "--osechic-press-y": "50%",
  transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}`,
  transitionProperty: {
    default: "transform, background-color",
    "@media (prefers-reduced-motion: reduce)": "none",
  },
  transitionTimingFunction: tokens["--osechi-ease-out"],
  userSelect: "none",
} as const;

export const calendarHeaderLook = stylex.create({ calendarHeaderControl: arrow });

export const miniCalendarLook = stylex.create({
  control: {
    ...arrow,
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-lg"]})`,
    color: tokens["--osechi-color-text"],
    opacity: { default: null, ":disabled": 0.3, "[data-disabled]": 0.3 },
  },
});
