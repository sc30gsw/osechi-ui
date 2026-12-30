import { listAfter, type ListOperation } from "#/src/internal-lists.ts";
import { isListLength, type PathSegments, splitPath } from "#/src/internal-path-text.ts";
import { isContainer, isCopyable } from "#/src/internal-values.ts";

const lengthKey = "length";

export function childOf(container: unknown, key: PropertyKey): unknown {
  const boxed: object = Object(container);
  return Object.hasOwn(boxed, key) ? Reflect.get(boxed, key) : undefined;
}

export function getPath(path: unknown, values: unknown): unknown {
  const segments = splitPath(path);
  if (segments === undefined || !isContainer(values)) return undefined;
  return segments.reduce<unknown>(
    (current, segment) => (current === null ? null : childOf(current, segment)),
    values,
  );
}

export function hasPath(path: string, values: object): boolean {
  const end = splitPath(path)?.reduce<{ isOwn: boolean; value: unknown }>(
    ({ value }, segment) => ({
      isOwn: Object.hasOwn(Object(value), segment),
      value: childOf(value, segment),
    }),
    { isOwn: false, value: values },
  );
  return end?.isOwn === true;
}

function emptyCopyOf(target: object): object {
  return Array.isArray(target) ? target.slice() : Object.create(Object.getPrototypeOf(target));
}

function copyWith(target: object, key: string, value: unknown): object {
  const copy = emptyCopyOf(target);
  const written = { value, writable: true, enumerable: true, configurable: true };
  for (const own of Reflect.ownKeys(target)) {
    const descriptor = own === key ? written : Reflect.getOwnPropertyDescriptor(target, own);
    if (descriptor !== undefined && !Object.hasOwn(copy, own)) {
      Object.defineProperty(copy, own, descriptor);
    }
  }
  if (Array.isArray(copy)) Reflect.set(copy, key, value);
  else Object.defineProperty(copy, key, written);
  return copy;
}

function withEntry(target: object, key: string, value: unknown): object {
  if (Array.isArray(target) && key === lengthKey && !isListLength(value)) return target;
  if (Object.hasOwn(target, key) && Object.is(Reflect.get(target, key), value)) return target;
  return copyWith(target, key, value);
}

function rewritten(target: object, segments: PathSegments, depth: number, value: unknown): object {
  const key = segments.at(depth) ?? "";
  if (depth === segments.length - 1) return withEntry(target, key, value);
  const child = childOf(target, key);
  if (!isCopyable(child)) return target;
  return withEntry(target, key, rewritten(child, segments, depth + 1, value));
}

export function setPath<Values>(path: unknown, value: unknown, values: Values): Values {
  const segments = splitPath(path);
  if (segments === undefined || !isCopyable(values)) return values;
  return rewritten(values, segments, 0, value) as Values;
}

export function changeListAt<Values>(
  path: string,
  operation: ListOperation,
  values: Values,
): Values {
  const list = getPath(path, values);
  if (!Array.isArray(list)) return values;
  const after = listAfter(list, operation);
  return after === list ? values : setPath(path, after, values);
}
