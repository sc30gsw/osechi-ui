import type { JSX } from "@solidjs/web";
import { checkerboard } from "#/src/checkerboard.stylex.ts";
import type { ColorSliderChannel } from "#/src/color-slider.tsx";
import { isWritableValue } from "#/src/css-syntax.ts";
import { remOf, scaled } from "#/src/scale.ts";

const shownColor = "--osechic-slider-color";

const innerLine: JSX.CSSProperties = {
  "--color-slider-line": `inset 0 0 0 ${remOf(1)} rgba(0, 0, 0, 0.1)`,
};

const checkers: JSX.CSSProperties = {
  "--color-slider-image": checkerboard.image,
  "--color-slider-tile": scaled(checkerboard.size),
};

function gradientBetweenCaps(colors: readonly string[]): string {
  const cap = "var(--color-slider-cap, 0px)";
  const stops = colors.map(
    (color, at) => `${color} calc(${cap} + (100% - 2 * ${cap}) * ${at / (colors.length - 1)})`,
  );
  return `linear-gradient(to right, ${stops.join(", ")})`;
}

export const fullColor = (hue: number) => `hsl(${hue}, 100%, 50%)`;

const everyHue = gradientBetweenCaps([0, 60, 120, 180, 240, 300, 360].map(fullColor));
const fade = gradientBetweenCaps(["transparent", `var(${shownColor})`]);

export const hueOverlays: readonly JSX.CSSProperties[] = [
  { "--color-slider-image": everyHue },
  innerLine,
];

export const hueThumb = (hue: number): JSX.CSSProperties => ({
  "background-color": fullColor(hue),
});

export function alphaOverlays(given: string): readonly JSX.CSSProperties[] {
  const color = isWritableValue(given) ? given : undefined;
  return [
    checkers,
    { [shownColor]: color, "--color-slider-image": color === undefined ? undefined : fade },
    innerLine,
  ];
}

export function alphaThumb(given: string, alpha: number): JSX.CSSProperties {
  if (!isWritableValue(given)) return {};
  const tint = `color-mix(in srgb, ${given} ${alpha * 100}%, transparent)`;
  return {
    "--color-slider-thumb-image": `linear-gradient(${tint}, ${tint}), ${checkerboard.image}`,
  };
}

export const hueChannel: ColorSliderChannel = {
  max: 360,
  rounded: Math.round,
  valueText: (hue) => `${Math.round(hue)}°`,
};

export const alphaChannel: ColorSliderChannel = {
  max: 1,
  rounded: (alpha) => Math.round(alpha * 100) / 100,
  valueText: (alpha) => `${Math.round(alpha * 100)}%`,
};
