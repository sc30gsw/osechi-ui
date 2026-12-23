import { isWrappable } from "solid-js";

export function isContainer(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

export function tagOf(value: unknown): string {
  return Object.prototype.toString.call(value);
}

const plainTag = "[object Object]";

export function isRecord(value: unknown): value is object {
  return isContainer(value) && tagOf(value) === plainTag && isWrappable(value);
}

export function isCopyable(value: unknown): value is object {
  return Array.isArray(value) || isRecord(value);
}

export function isClassInstance(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value);
  return (
    !Array.isArray(value) && isContainer(prototype) && Object.getPrototypeOf(prototype) !== null
  );
}

type Reading = (value: object) => unknown;

const readings: readonly Reading[] = [(value) => value.valueOf(), String] as const;

function readWith(reading: Reading, value: object): unknown {
  try {
    return reading(value);
  } catch {
    return undefined;
  }
}

function isReadableBy(reading: Reading, value: object): boolean {
  const result = readWith(reading, value);
  return result !== undefined && !isContainer(result) && result !== tagOf(value);
}

type Collection = ReadonlyMap<unknown, unknown> | ReadonlySet<unknown>;

const collectionTags: readonly string[] = ["[object Map]", "[object Set]"] as const;

function isCollection(value: object): value is Collection {
  return collectionTags.includes(tagOf(value));
}

function entriesMissingFrom(other: Collection, own: Collection): [unknown, unknown][] {
  const held = new Map<unknown, unknown>(other.entries());
  return Array.from(own.entries()).filter(
    ([key, value]) => !held.has(key) || !isDeepEqual(value, held.get(key)),
  );
}

function collectionsEqual(left: Collection, right: Collection): boolean {
  if (left.size !== right.size) return false;
  const unmatched = entriesMissingFrom(left, right);
  return entriesMissingFrom(right, left).every((entry) => {
    const at = unmatched.findIndex((candidate) => isDeepEqual(entry, candidate));
    if (at === -1) return false;
    unmatched.splice(at, 1);
    return true;
  });
}

const fileParts = ["name", "size", "type", "lastModified"] as const;

function isFile(value: object): value is File {
  return tagOf(value) === "[object File]";
}

const fileListTag = "[object FileList]";

function ownKeysEqual(left: object, right: object): boolean {
  const keys = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every(
      (key) =>
        Object.hasOwn(right, key) && isDeepEqual(Reflect.get(left, key), Reflect.get(right, key)),
    )
  );
}

function instancesEqual(left: object, right: object): boolean {
  if (isCollection(left) && isCollection(right)) return collectionsEqual(left, right);
  if (isFile(left) && isFile(right)) {
    return fileParts.every((part) => left[part] === right[part]);
  }
  const reading = readings.find((each) => [left, right].every((side) => isReadableBy(each, side)));
  if (reading !== undefined) return isDeepEqual(reading(left), reading(right));
  const isOpaque = Object.keys(left).length === 0 && tagOf(left) !== fileListTag;
  return !isOpaque && ownKeysEqual(left, right);
}

function containersEqual(left: object, right: object): boolean {
  if (
    tagOf(left) !== tagOf(right) ||
    Object.getPrototypeOf(left) !== Object.getPrototypeOf(right)
  ) {
    return false;
  }
  if (Array.isArray(left) && Array.isArray(right) && left.length !== right.length) return false;
  return isClassInstance(left) ? instancesEqual(left, right) : ownKeysEqual(left, right);
}

export function isDeepEqual(left: unknown, right: unknown): boolean {
  if (left === right || (Number.isNaN(left) && Number.isNaN(right))) return true;
  return isContainer(left) && isContainer(right) && containersEqual(left, right);
}
