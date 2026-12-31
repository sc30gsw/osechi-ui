import { type Given, inRgb, sameInRgb, type Shade } from "#/src/internal-color-space.ts";
import { usualLightnessOf } from "#/src/internal-lightness.ts";
import { within } from "#/src/internal-numbers.ts";

export type Tuning = {
  readonly baseShade: number | "auto";
  readonly lightest: number;
  readonly darkest: number;
  readonly lightestChroma: number;
  readonly darkestChroma: number;
  readonly hueShift: number;
};

export type ShadeNumber = (typeof shadeNumbers)[number];

export type Shades = { readonly base: ShadeNumber; readonly shades: readonly Given[] };

type Ends = { readonly top: number; readonly bottom: number };

const shadeNumbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
const lastShade = 9;
const grayBelowChroma = 0.015;
const leastStep = 0.01;
const lightestAllowed = 0.995;
const darkestAllowed = 0.02;
const steepestRatio = 1.25;
const firstDarkShade = 7;

function between(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

function endsAround(lightness: number, base: number, { lightest, darkest }: Tuning): Ends {
  const top = Math.max(lightest, lightness + base * leastStep);
  const bottom = Math.min(darkest, lightness - (lastShade - base) * leastStep);
  return {
    top: within(top, lightness, lightestAllowed),
    bottom: within(bottom, darkestAllowed, lightness),
  };
}

function darkStepOverLightStep(lightness: number, base: number, { top, bottom }: Ends): number {
  return (lightness - bottom) / (lastShade - base) / ((top - lightness) / base);
}

function darkSideExcess(
  lightness: number,
  base: number,
  usual: readonly number[],
  tuning: Tuning,
): number {
  if (base === lastShade) return 0;
  const [top = lightness] = usual;
  const usualRatio = darkStepOverLightStep(usual[base] ?? lightness, base, {
    top,
    bottom: usual[lastShade] ?? lightness,
  });
  const ratio = darkStepOverLightStep(lightness, base, endsAround(lightness, base, tuning));
  if (!Number.isFinite(ratio) || ratio <= 0) return 0;
  const steepest = steepestRatio * Math.max(1, usualRatio);
  const flattest = 1 / (steepestRatio * Math.max(1, 1 / usualRatio));
  if (ratio > steepest) return Math.log(ratio / steepest);
  return ratio < flattest ? Math.log(ratio / flattest) : 0;
}

function baseOf({ l, h }: Shade, isGray: boolean, tuning: Tuning): number {
  const { baseShade } = tuning;
  if (baseShade !== "auto" && Number.isFinite(baseShade)) {
    return within(Math.round(baseShade), 0, lastShade);
  }
  const usual = usualLightnessOf(isGray ? undefined : h);
  const distances = usual.map((lightness) => Math.abs(lightness - l));
  const excessAt = (base: number) => darkSideExcess(l, base, usual, tuning);
  let base = distances.indexOf(Math.min(...distances));
  while (
    base >= firstDarkShade &&
    excessAt(base) > 0 &&
    Math.abs(excessAt(base - 1)) < excessAt(base)
  ) {
    base -= 1;
  }
  return base;
}

export function shadesOf({ shade: given, rgb }: Given, tuning: Tuning): Shades {
  const isGray = given.c < grayBelowChroma;
  const base = shadeNumbers[baseOf(given, isGray, tuning)] ?? lastShade;
  const { top, bottom } = endsAround(given.l, base, tuning);
  const shadeAt = (shade: number): Given => {
    if (shade === base) return { shade: sameInRgb({ shade: given, rgb }), rgb };
    const [end, chroma, steps] =
      shade < base
        ? [top, tuning.lightestChroma, base]
        : [bottom, tuning.darkestChroma, lastShade - base];
    const share = Math.abs(shade - base) / steps;
    const made = inRgb({
      ...given,
      l: between(given.l, end, share),
      c: isGray ? given.c : between(given.c, given.c * chroma, share),
      h: given.h + (tuning.hueShift * (shade - base)) / lastShade,
    });
    return { shade: made, rgb: undefined };
  };
  return { base, shades: shadeNumbers.map(shadeAt) };
}
