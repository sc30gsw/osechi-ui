import { createHeldRepeat } from "#/src/internal-hold-repeat.ts";
import type { HoldRepeatOptions } from "#/src/types.ts";

export type HoldRepeatReturn = {
  /** Runs the callback at once, then again and again. Called during a hold, it starts a new one. */
  readonly start: () => void;
  /** Stops the hold. Does nothing without one. */
  readonly stop: () => void;
};

/**
 * Runs `onTrigger` once at `start`, again after `delay`, and then every `interval` until `stop`, as
 * a key does that is held down. Without `delay` or `interval` it runs once for each `start`.
 *
 * `interval` can be a function of how many times the hold has run, to go faster the longer it
 * lasts. When `onTrigger` itself calls `stop`, nothing more runs. The hold ends without `onStop`
 * when the owner is disposed. Both commands do nothing on the server and once the owner is
 * disposed.
 *
 * To start and stop with the user's press of an element, use `createHoldRepeatHandlers`.
 *
 * ```tsx
 * const { start, stop } = createHoldRepeat(() => setCount((count) => count + 1), {
 *   delay: 400,
 *   interval: (count) => Math.max(200 - count * 10, 30),
 * });
 * ```
 */
export function createHoldRepeat(
  onTrigger: () => void,
  options?: HoldRepeatOptions,
): HoldRepeatReturn {
  const { start, stop } = createHeldRepeat(onTrigger, options);
  return { start, stop };
}
