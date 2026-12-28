import type { Accessor } from "solid-js";
import { access } from "#/src/internal-access.ts";
import { createPacedState } from "#/src/internal-paced-state.ts";
import type { DebounceOptions, MaybeAccessor, PacedStateRequest, ReadOnce } from "#/src/types.ts";

/**
 * A value whose setter takes effect once calls have stopped for `wait` milliseconds, with the
 * request of the last call. It starts at `defaultValue`. A request is a value, or a function that
 * gets the value as it is when the request takes effect.
 *
 * With `leading`, the first request takes effect at once, and the last one of those that follow it
 * once they stop for `wait`. `wait` and `leading` are read when the setter is called. A request
 * that waits is dropped when the owner is disposed. The setter does nothing on the server. While
 * `wait` is still loading it throws Solid's `NotReadyError` and changes nothing, and a `leading`
 * that is still loading is `false`.
 *
 * ```tsx
 * const [query, setQuery] = createDebouncedState("", 200);
 * return <input onInput={(event) => setQuery(event.currentTarget.value)} />;
 * ```
 */
export function createDebouncedState<T>(
  defaultValue: ReadOnce<T>,
  wait: MaybeAccessor<number>,
  options?: DebounceOptions,
): [value: Accessor<T>, setValue: (next: PacedStateRequest<T>) => void] {
  return createPacedState(defaultValue, "debouncedValue", {
    wait,
    leading: () => access(options?.leading),
  });
}
