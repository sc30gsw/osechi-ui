import { isContainer, isCopyable } from "#/src/internal-values.ts";

export type PathSegments = readonly [string, ...string[]];

const unsafeSegments: readonly string[] = ["__proto__"] as const;

const lengthKey = "length";

const longestList = 2 ** 32 - 1;

export function splitPath(path: unknown): PathSegments | undefined {
  if (typeof path !== "string") return undefined;
  const [first = "", ...rest] = path.split(".");
  const segments: PathSegments = [first, ...rest];
  return segments.some((segment) => unsafeSegments.includes(segment)) ? undefined : segments;
}

export function joinPath(parent: string | undefined, key: string): string {
  return parent === undefined ? key : `${parent}.${key}`;
}

function isWholeUpTo(value: number, most: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= most;
}

export function isListIndex(index: number): boolean {
  return isWholeUpTo(index, longestList - 1);
}

export function isIndexSegment(segment: string): boolean {
  return isListIndex(Number(segment)) && String(Number(segment)) === segment;
}

export function isNestedUnder(key: string, path: string): boolean {
  return key.startsWith(`${path}.`);
}

export function isAtOrUnder(key: string, path: string): boolean {
  return key === path || isNestedUnder(key, path);
}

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

function isListLength(value: unknown): boolean {
  return typeof value === "number" && isWholeUpTo(value, longestList);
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
