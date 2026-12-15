import { createStore, reconcile } from "solid-js";
import { isContainer, tagOf } from "#/src/internal-values.ts";

type Staged<State extends object, View extends object> = {
  read: () => State;
  view: () => View;
  track: () => number;
  write: (patch: Partial<State>) => void;
};

type Mirror<View> = { view: View; revision: number };

type Rows = { ids: WeakMap<object, number>; next: number };

const plainTag = "[object Object]";

const rowKey = Symbol("row");

function isPlain(value: unknown): value is object {
  return isContainer(value) && tagOf(value) === plainTag;
}

function rowId(rows: Rows, item: object, matched: unknown, used: Set<number>): number {
  const own = rows.ids.get(item);
  const inherited = isContainer(matched) ? rows.ids.get(matched) : undefined;
  const id = own ?? inherited;
  if (id !== undefined && !used.has(id)) {
    if (own === undefined) rows.ids.set(item, id);
    return id;
  }
  rows.next += 1;
  if (own === undefined) rows.ids.set(item, rows.next);
  return rows.next;
}

function copyList(list: readonly unknown[], previous: unknown, rows: Rows): unknown[] {
  const before = Array.isArray(previous) ? previous : [];
  const priorItems = new Set(before);
  const nextItems = new Set(list);
  const used = new Set<number>();
  return list.map((item, index) => {
    if (!isContainer(item)) return item;
    const prior: unknown = before[index];
    const matched = priorItems.has(item) ? item : nextItems.has(prior) ? undefined : prior;
    const id = rowId(rows, item, matched, used);
    used.add(id);
    const copy = freshCopy(item, matched, rows);
    if (copy !== item) Object.defineProperty(copy, rowKey, { value: id });
    return copy;
  });
}

function freshCopy<Value>(value: Value, previous: unknown, rows: Rows): Value {
  if (Array.isArray(value)) return copyList(value, previous, rows) as Value;
  if (!isPlain(value)) return value;
  const copy: object = Object.create(Object.getPrototypeOf(value));
  for (const [key, member] of Object.entries(value)) {
    Object.defineProperty(copy, key, {
      value: freshCopy(member, isPlain(previous) ? Reflect.get(previous, key) : undefined, rows),
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
  return copy as Value;
}

function keyOfRow(row: object): unknown {
  return Reflect.get(row, rowKey);
}

function changedBy<State extends object>(state: State, patch: Partial<State>): boolean {
  return Object.entries(patch).some(([key, value]) => !Object.is(Reflect.get(state, key), value));
}

export function createStaged<State extends object, View extends object>(
  initial: State,
  viewOf: (state: State) => View,
): Staged<State, View> {
  const rows: Rows = { ids: new WeakMap(), next: 0 };
  const cell = { state: initial, revision: 0, shown: viewOf(initial) };
  const [mirror, setMirror] = createStore<Mirror<View>>({
    view: freshCopy(cell.shown, undefined, rows),
    revision: 0,
  });
  return {
    read: () => cell.state,
    view: () => mirror.view,
    track: () => mirror.revision,
    write: (patch) => {
      if (!changedBy(cell.state, patch)) return;
      cell.state = { ...cell.state, ...patch };
      cell.revision += 1;
      const shown = viewOf(cell.state);
      const view = freshCopy(shown, cell.shown, rows);
      cell.shown = shown;
      setMirror(reconcile({ view, revision: cell.revision }, keyOfRow));
    },
  };
}
