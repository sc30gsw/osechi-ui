import * as stylex from "@stylexjs/stylex";
import { checkboxLengths } from "#/src/checkbox-shape.stylex.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { fieldGround } from "#/src/field-ground.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { inlineControlLengths, inlineControlMotion } from "#/src/inline-control.stylex.ts";
import { noRing, type RingStyles, themeRings } from "#/src/interaction-classes.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { shrinks, statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const checked = {
  any: "[data-checked]",
  light: '[data-checked][data-variant="light"]',
  outline: '[data-checked][data-variant="outline"]',
} as const;
const drawn = "[data-drawn]";

const iconInTheBox = {
  alignItems: "center",
  display: "flex",
  justifyContent: "center",
  pointerEvents: "none",
  position: "absolute",
  strokeDasharray: {
    default: null,
    [drawn]: checkboxLengths.tickDashes,
  },
  transitionDuration: {
    default: inlineControlMotion.iconDuration,
    [drawn]: `${inlineControlMotion.iconDuration}, ${inlineControlMotion.lineDuration}`,
  },
  transitionProperty: {
    default: "opacity, transform",
    [drawn]: {
      default: "opacity, stroke-dashoffset",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    "@media (prefers-reduced-motion: reduce)": "none",
  },
  transitionTimingFunction: tokens["--osechi-ease-out"],
} as const;

export const indicatorLook = stylex.create({
  root: {
    backgroundColor: {
      default: fieldGround.color,
      [checked.any]: variantColors.background,
    },
    borderColor: {
      default: "transparent",
      [checked.any]: variantColors.background,
      [checked.light]: "transparent",
      [checked.outline]: variantColors.border,
    },
    borderStyle: "solid",
    borderWidth: inlineControlLengths.border,
    boxShadow: fieldGround.shadow,
    boxSizing: "border-box",
    flexShrink: 0,
    opacity: {
      default: null,
      "[data-disabled]": statuses.disabledOpacity,
    },
    position: "relative",
    transitionProperty: {
      default: "background-color, border-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
  icon: iconInTheBox,
});

export const inlineControlLook = stylex.create({
  inner: {
    transform: {
      default: null,
      ":has(> :enabled:active)": {
        default: shrinks.to95,
        "@media (prefers-reduced-motion: reduce)": "none",
      },
    },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: inlineControlMotion.iconDuration,
    transitionProperty: "transform",
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
  icon: iconInTheBox,
  labelWrapper: {
    display: "flex",
    flexDirection: "column",
    fontFamily: tokens["--osechi-font-family"],
    minWidth: 0,
    rowGap: "0.25rem",
  },
  label: {
    color: tokens["--osechi-color-text"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    overflowWrap: "break-word",
    userSelect: "none",
  },
});

const mouse = "@media (hover: hover)";
const hovered = ":hover:not(:disabled)";
const chosen = ":is([data-checked], [data-indeterminate])";

export const inlineCardLook = stylex.create({
  root: {
    "--card-radius": `var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]})`,
    "--osechi-field-fill": "100%",
    "--osechi-field-shadow": fieldGround.shadowOnGrey,
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: {
      default: tokens["--osechi-color-surface"],
      [`${hovered}:not(${chosen})`]: {
        default: null,
        [mouse]: tokens["--osechi-color-field-hover"],
      },
      [chosen]: primaryColors["1"],
      [`${chosen}${hovered}`]: { default: null, [mouse]: primaryColors["2"] },
    },
    borderColor: {
      default: "transparent",
      [`${chosen}:not(:focus-visible)`]: primaryColors["6"],
    },
    borderRadius: "var(--card-radius)",
    borderStyle: {
      default: "none",
      "[data-with-border]": "solid",
    },
    borderWidth: inlineControlLengths.border,
    boxShadow: tokens["--osechi-shadow-xs"],
    boxSizing: "border-box",
    color: "inherit",
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
    },
    display: "block",
    font: "inherit",
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    padding: 0,
    textAlign: "start",
    touchAction: "manipulation",
    transform: {
      default: null,
      ":active:not(:disabled)": {
        default: shrinks.to985,
        "@media (prefers-reduced-motion: reduce)": "none",
      },
    },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: `${inlineControlMotion.duration}, ${inlineControlMotion.duration}, ${inlineControlMotion.pressDuration}`,
    transitionProperty: {
      default: "background-color, border-color, transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    WebkitUserSelect: "none",
    userSelect: "none",
    width: "100%",
  },
});

const chosenLine = stylex.create({
  always: {
    borderColor: {
      default: "transparent",
      [`${chosen}:not(:focus)`]: primaryColors["6"],
    },
  },
  never: {
    borderColor: {
      default: "transparent",
      [chosen]: primaryColors["6"],
    },
  },
});

export const inlineCardRings: RingStyles = {
  always: { ...themeRings.always, ...chosenLine.always },
  never: { ...themeRings.never, ...chosenLine.never },
  ownClass: { ...noRing, ...chosenLine.never },
};
