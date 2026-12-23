import { type Accessor, createMemo } from "solid-js";
import { access, accessUntracked } from "#/src/internal-access.ts";
import { sameItems } from "#/src/internal-equal.ts";
import { createValue } from "#/src/internal-value.ts";
import type { MaybeAccessor, ReadOnce } from "#/src/types.ts";

export type QueueOptions<T> = {
  /** The items it starts with. */
  initialValues?: ReadOnce<readonly T[]>;
  /** How many items `state` holds. A new limit splits the items again. */
  limit: MaybeAccessor<number>;
};

export type QueueReturn<T> = {
  /** The first `limit` items. */
  readonly state: Accessor<T[]>;
  /** The items after them, in order. */
  readonly queue: Accessor<T[]>;
  /** Appends the items after every item. */
  readonly add: (...items: T[]) => void;
  /** Replaces every item, `state` then `queue`, with what `fn` returns for a copy of them. */
  readonly update: (fn: (items: T[]) => T[]) => void;
  /** Drops the items after the first `limit`, read as of the last flush. */
  readonly cleanQueue: () => void;
};

/**
 * A list split in two: the first `limit` items in `state`, the rest waiting in `queue`, as a stack
 * of notifications shows a few and holds the others. Removing an item from `state` through
 * `update`, or raising `limit`, moves the next queued items up. Each request decides on the value
 * staged by the requests before it in the same tick, and one that leaves every item where it was
 * writes nothing.
 *
 * ```ts
 * const { state, queue, add, update } = createQueue<Notice>({ limit: 3 });
 * ```
 */
export function createQueue<T>(options: QueueOptions<T>): QueueReturn<T> {
  const items = createValue([...(accessUntracked(options.initialValues) ?? [])], sameItems);
  const request = (decide: (staged: T[]) => T[]) => {
    items.update(decide);
  };
  return {
    state: createMemo(() => items.get().slice(0, access(options.limit)), { equals: sameItems }),
    queue: createMemo(() => items.get().slice(access(options.limit)), { equals: sameItems }),
    add: (...added) => request((staged) => [...staged, ...added]),
    update: (fn) => request((staged) => [...fn([...staged])]),
    cleanQueue: () => request((staged) => staged.slice(0, accessUntracked(options.limit))),
  };
}
