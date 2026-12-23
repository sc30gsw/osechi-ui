import { type Accessor, createMemo, untrack } from "solid-js";
import { access, accessUntracked } from "#/src/internal-access.ts";
import { sameItems } from "#/src/internal-equal.ts";
import { createValue } from "#/src/internal-value.ts";
import type { MaybeAccessor, ReadOnce } from "#/src/types.ts";

export type SelectionOptions<T> = {
  /** The items to select from. Compared by identity, so give each row an id and list the ids. */
  data: MaybeAccessor<readonly T[]>;
  /** The items selected at the start. Default none. */
  defaultSelection?: ReadOnce<readonly T[] | undefined>;
  /** Whether a new `data` array clears the selection. Default `false`. */
  resetSelectionOnDataChange?: MaybeAccessor<boolean | undefined>;
};

export type SelectionHandlers<T> = {
  readonly select: (item: T) => void;
  readonly deselect: (item: T) => void;
  readonly toggle: (item: T) => void;
  /** Whether every item of `data` is selected. `false` while `data` is empty. */
  readonly isAllSelected: () => boolean;
  /** Whether at least one item of `data` is selected. */
  readonly isSomeSelected: () => boolean;
  /** Replaces the selection. An item given twice is selected once. */
  readonly setSelection: (items: readonly T[]) => void;
  readonly resetSelection: () => void;
};

export type SelectionReturn<T> = [selection: Accessor<T[]>, handlers: SelectionHandlers<T>];

type DataSeen<T> = { data: readonly T[]; resets: boolean; period: number };

type Selected<T> = { period: number; items: readonly T[] };

/**
 * Which items of a list are selected, in the order they were selected. An item stays selected when
 * it leaves `data`, unless `resetSelectionOnDataChange` is on. Then a new `data` array, or turning
 * the option on, clears the selection, along with every request made in the same tick.
 *
 * `isAllSelected` and `isSomeSelected` read the selection and `data`, so a call in JSX stays live.
 * Each request decides on the selection staged by the requests before it in the same tick, and one
 * that changes nothing writes nothing.
 *
 * ```tsx
 * const [selection, { toggle, isAllSelected }] = createSelection({ data: () => rowIds() });
 * ```
 */
export function createSelection<T>(options: SelectionOptions<T>): SelectionReturn<T> {
  const seen = createMemo<DataSeen<T>>((last) => {
    const data = access(options.data);
    const resets = access(options.resetSelectionOnDataChange) ?? false;
    if (last?.data === data && last.resets === resets) return last;
    const period = last === undefined ? 0 : last.period + (resets ? 1 : 0);
    return { data, resets, period };
  });
  const held = createValue<Selected<T>>(
    { period: 0, items: [...new Set(accessUntracked(options.defaultSelection))] },
    (left, right) => left.period === right.period && sameItems(left.items, right.items),
  );
  const itemsIn = ({ period, items }: Selected<T>, current: number) =>
    period === current ? items : [];
  const selection = createMemo(() => [...itemsIn(held.get(), seen().period)], {
    equals: sameItems,
  });
  const members = createMemo(() => new Set(selection()));
  const request = (decide: (staged: readonly T[]) => readonly T[]) => {
    const { period } = untrack(seen);
    held.update((staged) => ({ period, items: decide(itemsIn(staged, period)) }));
  };
  const added = (items: readonly T[], item: T) => (items.includes(item) ? items : [...items, item]);
  const without = (items: readonly T[], item: T) => {
    const kept = new Set(items);
    kept.delete(item);
    return [...kept];
  };
  return [
    selection,
    {
      select: (item) => request((staged) => added(staged, item)),
      deselect: (item) => request((staged) => without(staged, item)),
      toggle: (item) =>
        request((staged) => (staged.includes(item) ? without(staged, item) : added(staged, item))),
      isAllSelected: () => {
        const { data } = seen();
        return data.length > 0 && data.every((item) => members().has(item));
      },
      isSomeSelected: () => seen().data.some((item) => members().has(item)),
      setSelection: (items) => request(() => [...new Set(items)]),
      resetSelection: () => request(() => []),
    },
  ];
}
