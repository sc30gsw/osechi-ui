import type { Accessor } from "solid-js";
import { createPacedState } from "#/src/internal-paced-state.ts";
import type { MaybeAccessor, PacedStateRequest, ReadOnce } from "#/src/types.ts";

/**
 * A value that its setter changes at most once every `wait` milliseconds. It starts at
 * `defaultValue`. The first request takes effect at once. Of the requests that come during the wait
 * after a change, the last one takes effect when it ends, and another wait starts. A request is a
 * value, or a function that gets the value as it is when the request takes effect.
 *
 * `wait` is read each time a wait starts. A request that waits is dropped when the owner is
 * disposed. The setter does nothing on the server. While `wait` is still loading it throws
 * Solid's `NotReadyError` and changes nothing.
 *
 * ```tsx
 * const [position, setPosition] = createThrottledState(0, 100);
 * return <div onPointerMove={(event) => setPosition(event.clientX)}>{position()}</div>;
 * ```
 */
export function createThrottledState<T>(
  defaultValue: ReadOnce<T>,
  wait: MaybeAccessor<number>,
): [value: Accessor<T>, setValue: (next: PacedStateRequest<T>) => void] {
  return createPacedState(defaultValue, "throttle", { wait });
}
