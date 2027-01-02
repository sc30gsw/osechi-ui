import * as stylex from "@stylexjs/stylex";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { shrinks, statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

export const variantsOfToggle = ["light", "filled"] as const;

export type ToggleVariant = (typeof variantsOfToggle)[number];

export const toggleLook = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    backgroundColor: {
      default: tokens["--osechi-color-default"],
      ":hover:not([data-disabled])": {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default-hover"],
      },
      ":active:not([data-disabled])": tokens["--osechi-color-default-hover"],
      "[data-active]": "var(--toggle-active-bg)",
      "[data-active]:hover:not([data-disabled])": {
        default: null,
        "@media (hover: hover)": "var(--toggle-active-hover)",
      },
      "[data-active]:active:not([data-disabled])": "var(--toggle-active-hover)",
    },
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-text"],
      "[data-active]": "var(--toggle-active-color)",
      "[data-active]:hover:not([data-disabled])": {
        default: null,
        "@media (hover: hover)": "var(--toggle-active-color)",
      },
      "[data-active]:active:not([data-disabled])": "var(--toggle-active-color)",
    },
    cursor: {
      default: tokens["--osechi-cursor-type"],
      "[data-disabled]": "not-allowed",
    },
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: {
      default: tokens["--osechi-font-size-sm"],
      '[data-size="md"]': tokens["--osechi-font-size-md"],
      '[data-size="lg"]': tokens["--osechi-font-size-lg"],
      '[data-size="xl"]': tokens["--osechi-font-size-xl"],
    },
    fontWeight: tokens["--osechi-font-weight-medium"],
    gap: tokens["--osechi-spacing-xs"],
    height: "var(--toggle-size)",
    justifyContent: "center",
    lineHeight: 1,
    opacity: {
      default: null,
      "[data-disabled]": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    paddingBlock: 0,
    paddingInline: {
      default: 0,
      "[data-auto-width]": tokens["--osechi-control-padding-sm"],
      '[data-auto-width][data-size="xs"]': tokens["--osechi-control-padding-xs"],
      '[data-auto-width][data-size="md"]': tokens["--osechi-control-padding-md"],
      '[data-auto-width][data-size="lg"]': tokens["--osechi-control-padding-lg"],
      '[data-auto-width][data-size="xl"]': tokens["--osechi-control-padding-xl"],
    },
    position: "relative",
    textDecorationLine: "none",
    transform: {
      default: null,
      ":active:not([data-disabled], [data-joined])": shrinks.to97,
      '[data-size="xs"]:active:not([data-disabled], [data-joined])': shrinks.to98,
      '[data-size="md"]:active:not([data-disabled], [data-joined])': shrinks.to96,
    },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color, box-shadow",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}, ${tokens["--osechi-ease-out"]}`,
    userSelect: "none",
    whiteSpace: "nowrap",
    width: {
      default: "var(--toggle-size)",
      "[data-auto-width]": "auto",
    },
  },
});
