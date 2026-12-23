import { clamped } from "#/src/internal-scrub.ts";

/**
 * The angle, in degrees, rounded to the nearest multiple of `step` on a circle: `360` is `0`, and
 * so is an angle that is as near to `360` as to the multiple below it. An angle outside `0` to
 * `360` counts as the nearer of the two. The result has as many decimals as `step`.
 *
 * ```ts
 * normalizeRadialValue(46, 30); // 60
 * normalizeRadialValue(350, 30); // 0
 * ```
 */
export function normalizeRadialValue(degree: number, step: number): number {
  const angle = clamped(degree, 0, 360);
  const decimals = step.toString().split(".")[1]?.length ?? 0;
  const rounded = Number((Math.round(angle / step) * step).toFixed(decimals));
  return rounded >= 360 || 360 - angle <= Math.abs(angle - rounded) ? 0 : rounded;
}
