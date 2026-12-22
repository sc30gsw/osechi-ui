import { createStore, markRaw, reconcile } from "solid-js";
import { isContainer, isRecord } from "#/src/internal-values.ts";

type Staged<State extends object, View extends object> = {
  read: () => State;
  published: () => State;
  view: () => View;
  track: () => number;
  write: (patch: Partial<State>, moved?: MovedRows) => void;
  stage: (patch: Partial<State>) => void;
};

type MovedRows = { at: readonly string[]; slots: readonly (number | undefined)[] };

type Mirror<View> = { view: View; revision: number };

type Rows = { next: number };

const rowKey = Symbol("row");

function isKeylessInstance(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value);
  return (
    isContainer(prototype) &&
    Object.getPrototypeOf(prototype) !== null &&
    Reflect.ownKeys(value).length === 0
  );
}

function slotsOf(list: readonly unknown[], before: readonly unknown[]): (number | undefined)[] {
  const slots = list.map((item, index) => (Object.is(before[index], item) ? index : undefined));
  const claimed = new Set(slots);
  const free = new Map<unknown, number[]>();
  for (const [index, item] of before.entries()) {
    if (claimed.has(index)) continue;
    const indexes = free.get(item);
    if (indexes === undefined) free.set(item, [index]);
    else indexes.push(index);
  }
  const kept = slots.map((slot, index) => slot ?? free.get(list[index])?.shift());
  const taken = new Set(kept);
  return kept.map((slot, index) =>
    slot === undefined && index < before.length && !taken.has(index) ? index : slot,
  );
}

function under(moved: MovedRows | undefined, key: string): MovedRows | undefined {
  return moved?.at[0] === key ? { at: moved.at.slice(1), slots: moved.slots } : undefined;
}

function slotsFor(
  list: readonly unknown[],
  before: readonly unknown[],
  moved: MovedRows | undefined,
): readonly (number | undefined)[] {
  return moved?.at.length === 0 ? moved.slots : slotsOf(list, before);
}

function copyList(
  list: readonly unknown[],
  before: readonly unknown[],
  shown: readonly unknown[],
  rows: Rows,
  moved: MovedRows | undefined,
): unknown[] {
  const slots = slotsFor(list, before, moved);
  return list.map((item, index) => {
    if (!isContainer(item)) return item;
    const slot = slots[index];
    const previous = slot === undefined ? undefined : shown[slot];
    const prior: unknown = isContainer(previous) ? keyOfRow(previous) : undefined;
    const id = typeof prior === "number" ? prior : (rows.next += 1);
    const copy = freshCopy(
      item,
      slot === undefined ? undefined : before[slot],
      previous,
      rows,
      under(moved, String(index)),
    );
    if (copy !== item) Object.defineProperty(copy, rowKey, { value: id });
    return copy;
  });
}

function freshCopy<Value>(
  value: Value,
  before: unknown,
  shown: unknown,
  rows: Rows,
  moved?: MovedRows,
): Value {
  if (Array.isArray(value)) {
    return copyList(
      value,
      Array.isArray(before) ? before : [],
      Array.isArray(shown) ? shown : [],
      rows,
      moved,
    ) as Value;
  }
  if (!isRecord(value)) return value;
  if (isKeylessInstance(value)) return markRaw(value);
  const copy: object = Object.create(Object.getPrototypeOf(value));
  for (const [key, member] of Object.entries(value)) {
    Object.defineProperty(copy, key, {
      value: freshCopy(
        member,
        isRecord(before) ? Reflect.get(before, key) : undefined,
        isRecord(shown) ? Reflect.get(shown, key) : undefined,
        rows,
        under(moved, key),
      ),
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
  const rows: Rows = { next: 0 };
  const shown = viewOf(initial);
  const cell = {
    state: initial,
    published: initial,
    revision: 0,
    shown,
    copy: freshCopy(shown, undefined, undefined, rows),
  };
  const [mirror, setMirror] = createStore<Mirror<View>>({ view: cell.copy, revision: 0 });
  return {
    read: () => cell.state,
    published: () => cell.published,
    view: () => mirror.view,
    track: () => mirror.revision,
    write: (patch, moved) => {
      if (!changedBy(cell.state, patch)) return;
      cell.state = { ...cell.state, ...patch };
      cell.published = cell.state;
      cell.revision += 1;
      const shown = viewOf(cell.state);
      const view = freshCopy(shown, cell.shown, cell.copy, rows, moved);
      cell.shown = shown;
      cell.copy = view;
      setMirror(reconcile({ view, revision: cell.revision }, keyOfRow));
    },
    stage: (patch) => {
      cell.state = { ...cell.state, ...patch };
    },
  };
}
