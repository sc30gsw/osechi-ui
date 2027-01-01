import * as stylex from "@stylexjs/stylex";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { raised } from "#/src/raised.stylex.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { fingerRoom, targetSize } from "#/src/target-size.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";

const inAColumn = '[data-orientation="vertical"]';
const fromTheRight = `:is(${writingDirection.rightToLeft}):not(${inAColumn})`;

export const buttonLook = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    backgroundImage: variantColors.image,
    "--joined-shadow": {
      default: null,
      '[data-variant="default"]': raised.shadow,
    },
    boxShadow: {
      default: null,
      '[data-variant="default"]': raised.shadow,
    },
    boxSizing: "border-box",
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
      "[data-disabled]": "not-allowed",
    },
    fontFamily: tokens["--osechi-font-family"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    justifyContent: "center",
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
      '[data-variant="transparent"]:hover:not(:disabled, [data-disabled])': {
        default: null,
        "@media (hover: hover)": "0.7",
      },
      '[data-variant="transparent"]:active:not(:disabled, [data-disabled])': "0.7",
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    pointerEvents: {
      default: null,
      "[data-loading]": "none",
    },
    position: "relative",
    textDecorationLine: "none",
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color, box-shadow",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}, ${tokens["--osechi-ease-out"]}`,
    userSelect: "none",
    "::after": {
      content: `var(${fingerRoom.property}, none)`,
      inset: `min(0px, (100% - ${targetSize.finger}) / 2)`,
      position: "absolute",
    },
  },
  loader: {
    alignItems: "center",
    display: "inline-flex",
    inset: 0,
    justifyContent: "center",
    pointerEvents: "none",
    position: "absolute",
  },
});

export const buttonGroupLook = stylex.create({
  root: {
    "--joined-shadow-between": {
      default: raised.onlyAtTheTopAndBottom,
      [inAColumn]: raised.onlyAtTheSides,
    },
    "--joined-shadow-first": {
      default: raised.exceptAtTheRight,
      [fromTheRight]: raised.exceptAtTheLeft,
      [inAColumn]: raised.exceptAtTheBottom,
    },
    "--joined-shadow-last": {
      default: raised.exceptAtTheLeft,
      [fromTheRight]: raised.exceptAtTheRight,
      [inAColumn]: raised.exceptAtTheTop,
    },
    display: "inline-flex",
    flexDirection: {
      default: "row",
      [inAColumn]: "column",
    },
  },
});

export const buttonGroupSectionLook = stylex.create({
  root: {
    "--section-bg": {
      default: null,
      "[data-has-variant]": variantColors.background,
    },
    "--section-color": variantColors.color,
    "--section-fz": tokens["--osechi-font-size-sm"],
    "--section-height": tokens["--osechi-control-height-sm"],
    "--section-padding-x": tokens["--osechi-control-padding-sm"],
    alignItems: "center",
    backgroundColor: "var(--section-bg, var(--osechic-variant-background))",
    backgroundImage: variantColors.image,
    borderRadius: `var(--section-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`,
    "--joined-shadow": {
      default: null,
      '[data-variant="default"]': raised.shadow,
    },
    boxShadow: {
      default: null,
      '[data-variant="default"]': raised.shadow,
    },
    boxSizing: "border-box",
    color: "var(--section-color, var(--osechic-variant-color))",
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--section-fz)",
    fontWeight: tokens["--osechi-font-weight-medium"],
    height: "var(--section-height)",
    justifyContent: "center",
    paddingInline: "var(--section-padding-x)",
    verticalAlign: "middle",
  },
});
