import { createMediaQuery } from "#/src/create-media-query.ts";
import { reducedMotionQuery } from "#/src/internal-reduced-motion.ts";
import type { BrowserValue, ReadOnce } from "#/src/types.ts";

/**
 * Whether the user prefers reduced motion (`(prefers-reduced-motion: reduce)`), followed through
 * the media query list's `change` event.
 *
 * Its loading value is `initialValue`, read once, or `false`, and it stays so where the browser
 * has no `matchMedia`.
 *
 * ```ts
 * const reduced = createReducedMotion();
 * ```
 */
export function createReducedMotion(initialValue?: ReadOnce<boolean>): BrowserValue<boolean> {
  return createMediaQuery(reducedMotionQuery, initialValue);
}
