/**
 * The numbers from `start` to `end`, one apart, downwards when `end` is the smaller.
 *
 * ```ts
 * range(0, 3); // [0, 1, 2, 3]
 * range(3, 0); // [3, 2, 1, 0]
 * ```
 */
export function range(start: number, end: number): number[] {
  const step = Math.sign(end - start);
  return Array.from({ length: Math.abs(end - start) + 1 }, (_, index) => start + index * step);
}
