import { createHeldRepeat } from "#/src/internal-hold-repeat.ts";
import type { HoldRepeatOptions } from "#/src/types.ts";

export type HoldRepeatReturn = {
  /** Called during a hold, it starts a new one. */
  readonly start: () => void;
  readonly stop: () => void;
};

/**
 * Runs `onTrigger` once at `start`, again after `delay`, and then every `interval` until `stop`, as
 * a key does that is held down. Without `delay` or `interval` it runs once for each `start`.
 *
 * Both commands do nothing on the server and once the owner is disposed.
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
