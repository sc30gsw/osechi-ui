import { clamped } from "#/src/internal-number.ts";

/**
 * The angle, in degrees, rounded to the nearest multiple of `step` on a circle: `360` is `0`, and
 * so is an angle that is as near to `360` as to the multiple below it. An angle outside `0` to
 * `360` counts as the nearer of the two. The result has as many decimals as `step`.
 * A `step` of `0` counts as `1`, and the smallest other `step` is `0.000001`.
 *
 * ```ts
 * normalizeRadialValue(46, 30); // 60
 * normalizeRadialValue(350, 30); // 0
 * ```
 */
export function normalizeRadialValue(degree: number, step: number): number {
  if (!step) return normalizeRadialValue(degree, 1);
  const angle = clamped(degree, 0, 360);
  const decimals = step.toString().split(".")[1]?.length ?? 0;
  const rounded = Number((Math.round(angle / step) * step).toFixed(decimals));
  return rounded >= 360 || 360 - angle <= Math.abs(angle - rounded) ? 0 : rounded;
}
