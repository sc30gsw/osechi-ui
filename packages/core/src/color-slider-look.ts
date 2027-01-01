import * as stylex from "@stylexjs/stylex";
import { checkerboard } from "#/src/checkerboard.stylex.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { thumbEdge } from "#/src/thumb-edge.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const afterAnotherColorSlider = ":is([data-hue], [data-alpha]) + *";

const thumbSizes = {
  default: "1rem",
  '[data-size="xs"]': "0.5rem",
  '[data-size="sm"]': "0.75rem",
  '[data-size="lg"]': "1.25rem",
  '[data-size="xl"]': "1.375rem",
};

const bar = {
  "--color-slider-cap": "calc(var(--cp-thumb-size) / 2 + 0.125rem)",
  "--color-slider-outline": { default: "none", ":focus-visible": "solid" },
  WebkitTapHighlightColor: "transparent",
  cursor: tokens["--osechi-cursor-type"],
  height: "calc(var(--cp-thumb-size) + 0.25rem)",
  marginBlockStart: {
    default: 0,
    [`:is(${afterAnotherColorSlider})`]: "max(0.375rem, 1.25rem - var(--cp-thumb-size))",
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
  insetBlock: 0,
  insetInline: "calc(var(--color-slider-cap) * -1)",
  position: "absolute",
};

const thumb = {
  "--color-slider-border": "min(0.1875rem, var(--cp-thumb-size) * 0.1875)",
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
  sliderOverlay,
  thumb,
});

export const colorSliderLook = stylex.create({
  root: {
    ...bar,
    "--cp-thumb-size": thumbSizes,
  },
  sliderOverlay,
  thumb,
});
