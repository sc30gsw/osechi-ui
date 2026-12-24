import type { Accessor } from "solid-js";
import { createPacedValue } from "#/src/internal-paced-state.ts";
import type { MaybeAccessor } from "#/src/types.ts";

/**
 * The value of an accessor, updated at most once every `wait` milliseconds. Pass the accessor
 * itself, `() => props.value`, so its changes are followed. It starts at the first value, on the
 * server too. The first change shows at once. Of the changes that come during the wait after one
 * showed, the last shows when it ends, and another wait starts.
 *
 * `wait` is read each time a wait starts. A change that waits is dropped when the owner is
 * disposed. A read that returns the value the source already held is no change.
 A change that comes
 * while an option is still loading waits for it.
 *
 * ```ts
 * const shownProgress = createThrottledValue(() => props.progress, 250);
 * ```
 */
export function createThrottledValue<T>(
  value: Accessor<T>,
  wait: MaybeAccessor<number>,
): Accessor<T> {
  return createPacedValue(value, "throttle", { wait }).get;
}
