import * as stylex from "@stylexjs/stylex";
import { checkerboard } from "#/src/checkerboard.stylex.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { thumbEdge } from "#/src/thumb-edge.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const thin = '[data-look="thin"]';
const finger = "@media (pointer: coarse)";
const afterAnotherColorSlider = ":is([data-hue], [data-alpha]) + *";

const thumbSizes = {
  default: "1rem",
  '[data-size="xs"]': "0.5rem",
  '[data-size="sm"]': "0.75rem",
  '[data-size="lg"]': "1.25rem",
  '[data-size="xl"]': "1.375rem",
  [thin]: "1.125rem",
  [`${thin}[data-size="xs"]`]: "0.875rem",
  [`${thin}[data-size="sm"]`]: "1rem",
  [`${thin}[data-size="lg"]`]: "1.375rem",
  [`${thin}[data-size="xl"]`]: "1.625rem",
};

const bar = {
  "--color-slider-cap": {
    default: "calc(var(--cp-thumb-size) / 2 + 0.125rem)",
    [thin]: "calc(var(--cp-thumb-size) / 2)",
  },
  "--color-slider-outline": { default: "none", ":focus-visible": "solid" },
  "--color-slider-track": {
    default: "100%",
    [thin]: "calc(var(--cp-thumb-size) * 4 / 9)",
    [`${thin}[data-size="xs"]`]: "0.25rem",
    [`${thin}[data-size="sm"]`]: "0.375rem",
    [`${thin}[data-size="lg"]`]: "0.625rem",
    [`${thin}[data-size="xl"]`]: "0.75rem",
  },
  WebkitTapHighlightColor: "transparent",
  cursor: tokens["--osechi-cursor-type"],
  height: {
    default: "calc(var(--cp-thumb-size) + 0.25rem)",
    [thin]: {
      default: "var(--cp-thumb-size)",
      [finger]: "max(2.75rem, var(--cp-thumb-size))",
    },
  },
  marginBlockStart: {
    default: 0,
    [`:is(${afterAnotherColorSlider})`]: "max(0.375rem, 1.25rem - var(--cp-thumb-size))",
    [`${thin}:is(${afterAnotherColorSlider})`]: {
      default: `max(0.375rem, ${targetSize.minimum} - var(--cp-thumb-size))`,
      [finger]: "0.375rem",
    },
  },
  marginInline: "var(--color-slider-cap)",
  outlineStyle: "none",
  outlineWidth: focusRing.width,
  position: "relative",
  touchAction: "none",
  userSelect: "none",
  "::before": {
    content: '""',
    insetBlock: `min(0px, (100% - ${targetSize.minimum}) / 2)`,
    insetInline: "calc(var(--color-slider-cap) * -1)",
    position: "absolute",
  },
};

const sliderOverlay = {
  backgroundImage: "var(--color-slider-image, none)",
  backgroundPosition: checkerboard.position,
  backgroundSize: "var(--color-slider-tile, auto)",
  borderRadius: `var(--cp-radius, var(${defaultRadius.property}, 9999px))`,
  boxShadow: "var(--color-slider-line, none)",
  forcedColorAdjust: "none",
  insetBlock: "calc((100% - var(--color-slider-track)) / 2)",
  insetInline: "calc(var(--color-slider-cap) * -1)",
  position: "absolute",
};

const thumb = {
  "--color-slider-border": "min(0.1875rem, var(--cp-thumb-size) * 0.1875)",
  backgroundClip: { default: null, [thin]: "padding-box" },
  backgroundColor: { default: "transparent", [thin]: "white" },
  backgroundImage: { default: null, [thin]: "var(--color-slider-thumb-image, none)" },
  backgroundPosition: checkerboard.position,
  backgroundSize: "auto, 0.5rem 0.5rem",
  borderColor: "white",
  borderRadius: "50%",
  borderStyle: "solid",
  borderWidth: "var(--color-slider-border)",
  boxShadow: `${thumbEdge.shadow}, ${tokens["--osechi-shadow-md"]}`,
  boxSizing: "border-box",
  cursor: { default: "grab", "[data-dragging]": "grabbing" },
  forcedColorAdjust: "none",
  height: "var(--cp-thumb-size)",
  left: "var(--color-slider-at)",
  position: "absolute",
  top: "var(--color-slider-down, 50%)",
  transform: "translate(-50%, -50%)",
  width: "var(--cp-thumb-size)",
  "::after": {
    borderRadius: "50%",
    content: '""',
    forcedColorAdjust: "auto",
    inset: "calc(var(--color-slider-border) * -1)",
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: "var(--color-slider-outline)",
    outlineWidth: focusRing.width,
    position: "absolute",
  },
};

export const nestedSliderLook = stylex.create({
  root: { "--cp-thumb-size": thumbSizes },
  slider: bar,
  sliderOverlay: { ...sliderOverlay },
  thumb: { ...thumb },
});

export const colorSliderLook = stylex.create({
  root: {
    ...bar,
    "--cp-thumb-size": thumbSizes,
  },
  sliderOverlay: { ...sliderOverlay },
  thumb: { ...thumb },
});
