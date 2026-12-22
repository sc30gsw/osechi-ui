import type { Accessor } from "solid-js";
import { accessUntracked } from "#/src/internal-access.ts";
import { sameItems } from "#/src/internal-equal.ts";
import { createValue } from "#/src/internal-value.ts";
import type { ReadOnce } from "#/src/types.ts";

export type ListMove = { from: number; to: number };

export type ListStateHandlers<T> = {
  /** Replaces the list with a copy of `next`, or of what an updater returns for a copy of it. */
  readonly setState: (next: T[] | ((current: T[]) => T[])) => void;
  readonly append: (...items: T[]) => void;
  readonly prepend: (...items: T[]) => void;
  /** Inserts the items before `index`, in order. */
  readonly insert: (index: number, ...items: T[]) => void;
  readonly pop: () => void;
  readonly shift: () => void;
  readonly apply: (fn: (item: T, index: number) => T) => void;
  readonly applyWhere: (
    condition: (item: T, index: number) => boolean,
    fn: (item: T, index: number) => T,
  ) => void;
  /** Removes the items at these indices, counted in the list before the removal. */
  readonly remove: (...indices: number[]) => void;
  /** Moves the item at `from` so that it ends at `to`. Changes nothing when either holds no item. */
  readonly reorder: (move: ListMove) => void;
  /** Exchanges the items at `from` and `to`. Changes nothing when either holds no item. */
  readonly swap: (move: ListMove) => void;
  /** Replaces the item at `index`. Past the end, the indices between stay empty. */
  readonly setItem: (index: number, item: T) => void;
  /** Replaces the object at `index` with a shallow copy that sets `prop` to `value`. */
  readonly setItemProp: <K extends keyof T>(index: number, prop: K, value: T[K]) => void;
  readonly filter: (fn: (item: T, index: number) => boolean) => void;
};

/**
 * A list with commands that each make a new array. It starts with `initialValue`, which may be an
 * array or a function that returns one, `[]` by default. Only `reorder` and `swap` check their
 * indices; in the other commands one out of range does what the array method does. An index left
 * empty holds no item: it reads `undefined`, and `remove` and `filter` drop it. Each request
 * decides on the value staged by the requests before it in the same tick; a request that changes
 * nothing writes nothing. A request that leaves every item where it was changes nothing.
 *
 * ```ts
 * const [todos, { append, remove, setItemProp }] = createListState<Todo>([]);
 * ```
 */
export function createListState<T>(
  initialValue: ReadOnce<T[]> = [],
): [list: Accessor<T[]>, handlers: ListStateHandlers<T>] {
  const list = createValue([...accessUntracked(initialValue)], sameItems);
  const request = (decide: (staged: T[]) => T[]) => {
    list.update(decide);
  };
  const edit = (change: (copy: T[], staged: T[]) => void) =>
    request((staged) => {
      const copy = [...staged];
      change(copy, staged);
      return copy;
    });
  const move = (places: ListMove, change: (copy: T[], places: ListMove) => void) =>
    request((staged) => {
      const copy = [...staged];
      if (!(places.from in copy && places.to in copy)) return staged;
      change(copy, places);
      return copy;
    });
  return [
    list.get,
    {
      setState: (next) =>
        request((staged) => (typeof next === "function" ? next(staged.slice()) : next).slice()),
      append: (...items) => request((staged) => [...staged, ...items]),
      prepend: (...items) => request((staged) => [...items, ...staged]),
      insert: (index, ...items) =>
        request((staged) => [...staged.slice(0, index), ...items, ...staged.slice(index)]),
      pop: () =>
        edit((copy) => {
          copy.pop();
        }),
      shift: () =>
        edit((copy) => {
          copy.shift();
        }),
      apply: (fn) => request((staged) => staged.map((item, index) => fn(item, index))),
      applyWhere: (condition, fn) =>
        request((staged) =>
          staged.map((item, index) => (condition(item, index) ? fn(item, index) : item)),
        ),
      remove: (...indices) =>
        request((staged) => staged.filter((_item, index) => !indices.includes(index))),
      reorder: (places) =>
        move(places, (copy, { from, to }) => {
          copy.splice(to, 0, ...copy.splice(from, 1));
        }),
      swap: (places) =>
        move(places, (copy, { from, to }) => {
          [copy[from], copy[to]] = [copy[to], copy[from]];
        }),
      setItem: (index, item) =>
        edit((copy) => {
          copy[index] = item;
        }),
      setItemProp: (index, prop, value) =>
        edit((copy, staged) => {
          copy[index] = { ...(staged[index] as object), [prop]: value } as T;
        }),
      filter: (fn) => request((staged) => staged.filter(fn)),
    },
  ];
}
