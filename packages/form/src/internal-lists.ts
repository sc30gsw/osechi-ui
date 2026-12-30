import {
  isAtOrUnder,
  isIndexSegment,
  isListIndex,
  isNestedUnder,
  joinPath,
  splitPath,
} from "#/src/internal-path-text.ts";
import { type ReorderPayload } from "#/src/types.ts";

export type ListOperation<Item = unknown> =
  | { kind: "insert"; item: Item; index?: number }
  | { kind: "remove"; index: number }
  | ({ kind: "reorder" } & ReorderPayload)
  | { kind: "replace"; index: number; item: Item };

type ResolvedListOperation<Item = unknown> =
  | Exclude<ListOperation<Item>, { kind: "insert" }>
  | { kind: "insert"; item: Item; index: number };

function listIndexOf(segment: string): number | undefined {
  return isIndexSegment(segment) ? Number.parseInt(segment, 10) : undefined;
}

function spliceIndex(index: number, length: number): number {
  const start = Math.trunc(index) || 0;
  return start < 0 ? Math.max(length + start, 0) : Math.min(start, length);
}

function inRange<Item>(
  operation: ListOperation<Item>,
  length: number,
): ResolvedListOperation<Item> | undefined {
  switch (operation.kind) {
    case "insert":
      return {
        kind: "insert",
        item: operation.item,
        index: spliceIndex(operation.index ?? length, length),
      };
    case "remove":
    case "replace":
      return isListIndex(operation.index) && operation.index < length ? operation : undefined;
    case "reorder":
      return isListIndex(operation.from) && operation.from < length
        ? { kind: "reorder", from: operation.from, to: spliceIndex(operation.to, length - 1) }
        : undefined;
  }
}

function spliced<Item>(
  list: readonly Item[],
  start: number,
  removed: number,
  added: readonly Item[],
): readonly Item[] {
  return list.slice(0, start).concat(added, list.slice(start + removed));
}

function changed<Item>(
  list: readonly Item[],
  operation: ResolvedListOperation<Item>,
): readonly Item[] {
  switch (operation.kind) {
    case "insert":
      return spliced(list, operation.index, 0, [operation.item]);
    case "remove":
      return spliced(list, operation.index, 1, []);
    case "reorder":
      return spliced(
        spliced(list, operation.from, 1, []),
        operation.to,
        0,
        list.slice(operation.from, operation.from + 1),
      );
    case "replace":
      return spliced(list, operation.index, 1, [operation.item]);
  }
}

export function listAfter<Item>(
  list: readonly Item[],
  operation: ListOperation<Item>,
): readonly Item[] {
  const resolved = inRange(operation, list.length);
  return resolved === undefined ? list : changed(list, resolved);
}

export function slotsAfter(
  operation: ListOperation,
  slots: readonly number[],
): readonly (number | undefined)[] {
  const resolved = inRange(operation, slots.length);
  if (resolved === undefined || resolved.kind === "replace") return slots;
  return changed<number | undefined>(
    slots,
    resolved.kind === "insert" ? { ...resolved, item: undefined } : resolved,
  );
}

function reorderedIndex(index: number, move: ReorderPayload): number {
  if (index === move.from) return move.to;
  if (index < Math.min(move.from, move.to) || index > Math.max(move.from, move.to)) return index;
  return move.from < move.to ? index - 1 : index + 1;
}

function movedIndex(index: number, operation: ResolvedListOperation): number | undefined {
  switch (operation.kind) {
    case "insert":
      return index < operation.index ? index : index + 1;
    case "remove":
      if (index === operation.index) return undefined;
      return index > operation.index ? index - 1 : index;
    case "reorder":
      return reorderedIndex(index, operation);
    case "replace":
      return index === operation.index ? undefined : index;
  }
}

function movedKey(key: string, path: string, operation: ResolvedListOperation): string | undefined {
  if (!isNestedUnder(key, path)) return key;
  const [segment, ...rest] = splitPath(key.slice(path.length + 1)) ?? [""];
  const index = listIndexOf(segment);
  if (index === undefined) return key;
  const moved = movedIndex(index, operation);
  return moved === undefined ? undefined : rest.reduce(joinPath, joinPath(path, String(moved)));
}

export type Places = ReadonlyMap<string, string>;

export function keyAfter(
  key: string,
  path: string,
  operation: ListOperation,
  length: number,
): string | undefined {
  const resolved = inRange(operation, length);
  return resolved === undefined ? key : movedKey(key, path, resolved);
}

export function moveListKeys<Value>(
  path: string,
  operation: ListOperation,
  record: Readonly<Record<string, Value>>,
  length: number,
): Record<string, Value> {
  return Object.fromEntries(
    Object.entries(record).flatMap(([key, value]) => {
      const moved = keyAfter(key, path, operation, length);
      return moved === undefined ? [] : [[moved, value]];
    }),
  );
}

export function unjudgedRow(
  path: string,
  operation: ListOperation,
  length: number,
): string | undefined {
  const resolved = inRange(operation, length);
  return resolved?.kind === "insert" || resolved?.kind === "replace"
    ? joinPath(path, String(resolved.index))
    : undefined;
}

export function landedErrors<Value>(
  shown: Readonly<Record<string, Value>>,
  judged: Readonly<Record<string, Value>>,
  places: Places,
  unjudgedRows: readonly string[],
): Record<string, Value> {
  const kept = Object.entries(shown).filter(([key]) =>
    unjudgedRows.some((row) => isAtOrUnder(key, row)),
  );
  const landed = [...places.entries()].flatMap(([key, at]): [string, Value][] =>
    Object.hasOwn(judged, key) ? [[at, judged[key]]] : [],
  );
  return Object.fromEntries([...kept, ...landed]);
}
