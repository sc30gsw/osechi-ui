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

function saysSomething(result: unknown): boolean {
  return result !== undefined && !isContainer(result);
}

function readingsEqual(left: object, right: object): boolean {
  return readings.every((reading) => {
    const [first, second] = [readWith(reading, left), readWith(reading, right)];
    return first === second || !saysSomething(first) || !saysSomething(second);
  });
}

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

function containersEqual(left: object, right: object): boolean {
  if (
    tagOf(left) !== tagOf(right) ||
    Object.getPrototypeOf(left) !== Object.getPrototypeOf(right)
  ) {
    return false;
  }
  if (Array.isArray(left) && Array.isArray(right) && left.length !== right.length) return false;
  return ownKeysEqual(left, right) && (!isClassInstance(left) || readingsEqual(left, right));
}

export function isDeepEqual(left: unknown, right: unknown): boolean {
  if (left === right || (Number.isNaN(left) && Number.isNaN(right))) return true;
  return isContainer(left) && isContainer(right) && containersEqual(left, right);
}
