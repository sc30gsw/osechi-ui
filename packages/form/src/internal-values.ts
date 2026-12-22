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

const dateTag = "[object Date]";

const regexpTag = "[object RegExp]";

const regexpParts = ["source", "flags"] as const;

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
  const tag = tagOf(left);
  if (tag !== tagOf(right) || Object.getPrototypeOf(left) !== Object.getPrototypeOf(right)) {
    return false;
  }
  if (Array.isArray(left) && Array.isArray(right) && left.length !== right.length) return false;
  if (tag === dateTag) return Number(left) === Number(right);
  if (tag === regexpTag) {
    return regexpParts.every((part) => Reflect.get(left, part) === Reflect.get(right, part));
  }
  return ownKeysEqual(left, right);
}

export function isDeepEqual(left: unknown, right: unknown): boolean {
  if (left === right || (Number.isNaN(left) && Number.isNaN(right))) return true;
  return isContainer(left) && isContainer(right) && containersEqual(left, right);
}
