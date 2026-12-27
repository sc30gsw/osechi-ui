import type { Accessor } from "solid-js";
import { createPace } from "#/src/internal-pace.ts";
import { createPacedEffect } from "#/src/internal-paced-effect.ts";
import type { MaybeAccessor, PacedEffect } from "#/src/types.ts";

/**
 * Solid's `createEffect`, whose `effect` runs at most once every `wait` milliseconds. It runs at
 * once for the first value. Of the changes of `source` that come during the wait after a run, the
 * last one runs when it ends, and another wait starts.
 *
 * `effect` may return a function that cleans up. It is called before the next run and when the
 * owner is disposed. A run that waits is dropped when the owner is disposed. `wait` is read each
 * time a wait starts. Nothing runs on the server.
 *
 * ```tsx
 * createThrottledEffect(
 *   () => props.progress,
 *   (progress) => props.onReport(progress),
 *   1000,
 * );
 * ```
 */
export function createThrottledEffect<T>(
  source: Accessor<T>,
  effect: PacedEffect<T>,
  wait: MaybeAccessor<number>,
): void {
  createPacedEffect(createPace("throttle", { wait }), source, effect);
}
