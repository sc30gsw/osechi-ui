/**
 * The number, or the bound it passes. A bound of `undefined` holds nothing, and `max` wins over a
 * `min` above it.
 *
 * ```ts
 * clamp(100, 0, 5); // 5
 * clamp(-100, 0, undefined); // 0
 * ```
 */
export function clamp(value: number, min = -Infinity, max = Infinity): number {
  return Math.min(Math.max(value, min), max);
}
