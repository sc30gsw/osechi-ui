import type { Accessor } from "solid-js";
import { access } from "#/src/internal-access.ts";
import { createPacedValue } from "#/src/internal-paced-state.ts";
import type { DebounceOptions, MaybeAccessor } from "#/src/types.ts";

export type DebouncedValueHandlers = {
  /** Drops the change that waits, so the value stays as it is until the source changes again. */
  readonly cancel: () => void;
  /** Takes the change that waits now. */
  readonly flush: () => void;
};

/**
 * The value of an accessor, once it has stopped changing for `wait` milliseconds. Pass the accessor
 * itself, `() => props.query`, so its changes are followed. It starts at the first value, on the
 * server too. A read that returns the value the source already held is no change.
 *
 * With `leading`, the first change shows at once, and the last one of those that follow it shows
 * once they stop for `wait`. `wait` and `leading` are read when the source changes. A change that
 * waits is dropped when the owner is disposed. A change that comes while an option is still loading
 * waits for it, and `cancel` does not drop that change.
 *
 * ```tsx
 * const [query, cancel, { flush }] = createDebouncedValue(() => props.query, 300);
 * return <Results query={query()} />;
 * ```
 */
export function createDebouncedValue<T>(
  value: Accessor<T>,
  wait: MaybeAccessor<number>,
  options?: DebounceOptions,
): [value: Accessor<T>, cancel: () => void, handlers: DebouncedValueHandlers] {
  const { get, cancel, flush } = createPacedValue(value, "debouncedValue", {
    wait,
    leading: () => access(options?.leading),
  });
  return [get, cancel, { cancel, flush }];
}
