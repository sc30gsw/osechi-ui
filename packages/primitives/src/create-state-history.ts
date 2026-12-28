import { type Accessor, createMemo } from "solid-js";
import { accessUntracked } from "#/src/internal-access.ts";
import { sameItems } from "#/src/internal-equal.ts";
import { clamped } from "#/src/internal-number.ts";
import { createValue } from "#/src/internal-value.ts";
import type { ReadAtReset } from "#/src/types.ts";

export type StateHistoryHandlers<T> = {
  /** Drops every entry after the current one, then appends the value and makes it current. */
  readonly set: (value: T) => void;
  /** Moves back, 1 step by default, and stops at the first entry. */
  readonly back: (steps?: number) => void;
  /** Moves forward, 1 step by default, and stops at the last entry. */
  readonly forward: (steps?: number) => void;
  /** Returns to one entry, the initial value, read again as of the last flush. */
  readonly reset: () => void;
};

export type StateHistory<T> = {
  readonly history: Accessor<T[]>;
  /** The index of the current entry in `history`. */
  readonly current: Accessor<number>;
};

/**
 * A value with an undo history. It starts with one entry, `initialValue`. An `initialValue` that
 * changes reaches the history only at the next `reset`. Each request decides on the value staged by
 * the requests before it in the same tick; a request that changes nothing writes nothing, and so
 * does a move that lands on no entry, such as half a step.
 *
 * ```ts
 * const [text, { set, back, forward }, { history, current }] = createStateHistory("");
 * ```
 */
export function createStateHistory<T>(
  initialValue: ReadAtReset<T>,
): [value: Accessor<T>, handlers: StateHistoryHandlers<T>, history: StateHistory<T>] {
  const initial = () => ({ history: [accessUntracked(initialValue)], current: 0 });
  const state = createValue(
    initial(),
    (left, right) => left.current === right.current && sameItems(left.history, right.history),
  );
  const move = (steps: number) => {
    state.update((staged) => {
      const current = clamped(staged.current + steps, 0, staged.history.length - 1);
      return current in staged.history ? { history: staged.history, current } : staged;
    });
  };
  return [
    createMemo(() => state.get().history[state.get().current], { equals: Object.is }),
    {
      set: (value) => {
        state.update((staged) => ({
          history: [...staged.history.slice(0, staged.current + 1), value],
          current: staged.current + 1,
        }));
      },
      back: (steps = 1) => move(-steps),
      forward: (steps = 1) => move(steps),
      reset: () => {
        state.update(initial);
      },
    },
    {
      history: createMemo(() => state.get().history),
      current: createMemo(() => state.get().current),
    },
  ];
}
