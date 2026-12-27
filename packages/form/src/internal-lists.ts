import {
  getPath,
  isAtOrUnder,
  isIndexSegment,
  isListIndex,
  isNestedUnder,
  joinPath,
  setPath,
  splitPath,
} from "#/src/internal-paths.ts";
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
  return isIndexSegment(segment) ? Number(segment) : undefined;
}

function spliceIndex(index: number, length: number): number {
  const start = Math.trunc(index) || 0;
  return start < 0 ? Math.max(length + start, 0) : Math.min(start, length);
}

function inRange(operation: ListOperation, length: number): ResolvedListOperation | undefined {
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

function reordered<Item>(list: readonly Item[], from: number, to: number): Item[] {
  const copy = list.slice();
  if (from < to) copy.copyWithin(from, from + 1, to + 1);
  else copy.copyWithin(to + 1, to, from);
  if (Object.hasOwn(list, from)) copy[to] = list[from];
  else Reflect.deleteProperty(copy, to);
  return copy;
}

function changed<Item>(
  list: readonly Item[],
  operation: ResolvedListOperation<Item>,
): readonly Item[] {
  const copy = list.slice();
  switch (operation.kind) {
    case "insert":
      copy.splice(operation.index, 0, operation.item);
      return copy;
    case "remove":
      copy.splice(operation.index, 1);
      return copy;
    case "reorder":
      return reordered(list, operation.from, operation.to);
    case "replace":
      copy[operation.index] = operation.item;
      return copy;
  }
}

export function slotsAfter(operation: ListOperation, length: number): (number | undefined)[] {
  const slots = Array.from({ length }, (_slot, index) => index);
  const resolved = inRange(operation, length);
  if (resolved === undefined || resolved.kind === "replace") return slots;
  return [
    ...changed<number | undefined>(
      slots,
      resolved.kind === "insert" ? { ...resolved, item: undefined } : resolved,
    ),
  ];
}

export function changeListAt<Values>(
  path: string,
  operation: ListOperation,
  values: Values,
): Values {
  const list = getPath(path, values);
  if (!Array.isArray(list)) return values;
  const resolved = inRange(operation, list.length);
  return resolved === undefined ? values : setPath(path, changed(list, resolved), values);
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

export type Follow = (key: string) => string | undefined;

function followedKeys<Value>(
  record: Readonly<Record<string, Value>>,
  follow: Follow,
): Record<string, Value> {
  return Object.fromEntries(
    Object.entries(record).flatMap(([key, value]) => {
      const moved = follow(key);
      return moved === undefined ? [] : [[moved, value]];
    }),
  );
}

export function moveListKeys<Value>(
  path: string,
  operation: ListOperation,
  record: Readonly<Record<string, Value>>,
  length: number,
): Record<string, Value> {
  return followedKeys(record, followRows(path, operation, length));
}

export function followRows(path: string, operation: ListOperation, length: number): Follow {
  const resolved = inRange(operation, length);
  return (key) => (resolved === undefined ? key : movedKey(key, path, resolved));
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
  follow: Follow,
  unjudgedRows: readonly string[],
): Record<string, Value> {
  const kept = followedKeys(shown, (key) =>
    unjudgedRows.some((row) => isAtOrUnder(key, row)) ? key : undefined,
  );
  return { ...kept, ...followedKeys(judged, follow) };
}
