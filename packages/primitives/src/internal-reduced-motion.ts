import { browserMethod } from "#/src/internal-browser-api.ts";

export const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  return browserMethod(window, "matchMedia")?.(reducedMotionQuery)?.matches ?? false;
}
