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

type Verdicts = {
  known: Map<object, Map<object, boolean>>;
  assumed: { left: object; right: object }[];
};

function memberShape(value: unknown): string {
  return isContainer(value) || typeof value === "function"
    ? typeof value
    : `${typeof value} ${String(value)}`;
}

function shapeOf(value: unknown): string {
  if (!isContainer(value)) return memberShape(value);
  if (isClassInstance(value)) return tagOf(value);
  const members = Object.keys(value).map((key) => [key, memberShape(Reflect.get(value, key))]);
  return JSON.stringify(members.toSorted(([one = ""], [other = ""]) => (one < other ? -1 : 1)));
}

function collectionsEqual(left: Collection, right: Collection, verdicts: Verdicts): boolean {
  if (left.size !== right.size) return false;
  const held = new Map<unknown, unknown>(right.entries());
  const matched = new Set(
    Array.from(left.entries())
      .filter(([key, value]) => held.has(key) && valuesEqual(value, held.get(key), verdicts))
      .map(([key]) => key),
  );
  const restOf = (own: Collection) =>
    Array.from<[unknown, unknown]>(own.entries()).filter(([key]) => !matched.has(key));
  const candidates = Map.groupBy(restOf(right), ([key]) => shapeOf(key));
  return restOf(left).every(([key, value]) => {
    const alike = candidates.get(shapeOf(key)) ?? [];
    const at = alike.findIndex(
      ([otherKey, otherValue]) =>
        valuesEqual(key, otherKey, verdicts) && valuesEqual(value, otherValue, verdicts),
    );
    if (at === -1) return false;
    alike.splice(at, 1);
    return true;
  });
}

const fileParts = ["name", "size", "type", "lastModified"] as const;

function isFile(value: object): value is File {
  return tagOf(value) === "[object File]";
}

const fileListTag = "[object FileList]";

function ownKeysEqual(left: object, right: object, verdicts: Verdicts): boolean {
  const keys = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every(
      (key) =>
        Object.hasOwn(right, key) &&
        valuesEqual(Reflect.get(left, key), Reflect.get(right, key), verdicts),
    )
  );
}

function instancesEqual(left: object, right: object, verdicts: Verdicts): boolean {
  if (isCollection(left) && isCollection(right)) return collectionsEqual(left, right, verdicts);
  if (isFile(left) && isFile(right)) {
    return fileParts.every((part) => left[part] === right[part]);
  }
  const reading = readings.find((each) => [left, right].every((side) => isReadableBy(each, side)));
  if (reading !== undefined) return valuesEqual(reading(left), reading(right), verdicts);
  const isOpaque = Object.keys(left).length === 0 && tagOf(left) !== fileListTag;
  return !isOpaque && ownKeysEqual(left, right, verdicts);
}

function containersEqual(left: object, right: object, verdicts: Verdicts): boolean {
  if (
    tagOf(left) !== tagOf(right) ||
    Object.getPrototypeOf(left) !== Object.getPrototypeOf(right)
  ) {
    return false;
  }
  if (Array.isArray(left) && Array.isArray(right) && left.length !== right.length) return false;
  return isClassInstance(left)
    ? instancesEqual(left, right, verdicts)
    : ownKeysEqual(left, right, verdicts);
}

function equalUnlessRefuted(left: object, right: object, verdicts: Verdicts): boolean {
  const ofLeft = verdicts.known.get(left) ?? new Map<object, boolean>();
  const verdict = ofLeft.get(right);
  if (verdict !== undefined) return verdict;
  const pair = { left, right };
  verdicts.known.set(left, ofLeft.set(right, true));
  verdicts.assumed.push(pair);
  if (containersEqual(left, right, verdicts)) return true;
  for (const later of verdicts.assumed.splice(verdicts.assumed.lastIndexOf(pair))) {
    verdicts.known.get(later.left)?.delete(later.right);
  }
  ofLeft.set(right, false);
  return false;
}

function valuesEqual(left: unknown, right: unknown, verdicts: Verdicts): boolean {
  if (left === right || (Number.isNaN(left) && Number.isNaN(right))) return true;
  return isContainer(left) && isContainer(right) && equalUnlessRefuted(left, right, verdicts);
}

export function isDeepEqual(left: unknown, right: unknown): boolean {
  return valuesEqual(left, right, { known: new Map(), assumed: [] });
}
