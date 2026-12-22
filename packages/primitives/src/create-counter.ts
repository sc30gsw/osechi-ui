import type { Accessor } from "solid-js";
import { accessUntracked } from "#/src/internal-access.ts";
import { createValue } from "#/src/internal-value.ts";
import type { MaybeAccessor, ReadAtReset } from "#/src/types.ts";

/** Each option is read when a handler runs. */
export type CounterOptions = {
  /** The lowest count. Default `-Infinity`. */
  min?: MaybeAccessor<number>;
  /** The highest count. Default `Infinity`. */
  max?: MaybeAccessor<number>;
  /** How far `increment` and `decrement` move, taken as its absolute value. Default `1`. */
  step?: MaybeAccessor<number>;
};

export type CounterHandlers = {
  readonly increment: () => void;
  readonly decrement: () => void;
  readonly set: (value: number) => void;
  readonly reset: () => void;
};

/**
 * A number kept between `min` and `max`. It starts at `initialValue`, clamped.
 * `increment` and `decrement` move it by `step`, `set` writes a value, and `reset` goes to
 * the initial value, read again. Each clamps to the bounds, and a handler reads the bounds, `step`
 * and the initial value as of the last flush. An `initialValue` that changes moves the count only at
 * the next `reset`, and a count that is already out of new bounds stays until the next handler.
 * Each request decides on the value staged by the requests before it in the same tick; a request
 * that changes nothing writes nothing.
 *
 * ```ts
 * const [count, { increment, decrement, set, reset }] = createCounter(0, { min: 0, max: () => props.max });
 * ```
 */
export function createCounter(
  initialValue: ReadAtReset<number> = 0,
  options?: CounterOptions,
): [count: Accessor<number>, handlers: CounterHandlers] {
  const clamped = (value: number) =>
    Math.min(
      Math.max(value, accessUntracked(options?.min ?? -Infinity)),
      accessUntracked(options?.max ?? Infinity),
    );
  const step = () => Math.abs(accessUntracked(options?.step ?? 1));
  const initial = () => clamped(accessUntracked(initialValue));
  const count = createValue(initial());
  return [
    count.get,
    {
      increment: () => {
        count.update((staged) => clamped(staged + step()));
      },
      decrement: () => {
        count.update((staged) => clamped(staged - step()));
      },
      set: (value) => {
        count.update(() => clamped(value));
      },
      reset: () => {
        count.update(initial);
      },
    },
  ];
}
