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

export function isInstance(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value);
  return isContainer(prototype) && Object.getPrototypeOf(prototype) !== null;
}

const temporalTag = "[object Temporal.";

function textOf(value: unknown): string {
  return String(value);
}

function scalarOf(value: object): unknown {
  const tag = tagOf(value);
  if (tag.startsWith(temporalTag)) return textOf(value);
  if (Array.isArray(value) || !isInstance(value)) return value;
  const scalar: unknown = value.valueOf();
  if (!isContainer(scalar)) return scalar;
  const text = Object.keys(value).length === 0 ? textOf(value) : tag;
  return text === tag ? value : text;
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
  const scalar = scalarOf(left);
  return scalar === left ? ownKeysEqual(left, right) : scalar === scalarOf(right);
}

export function isDeepEqual(left: unknown, right: unknown): boolean {
  if (left === right || (Number.isNaN(left) && Number.isNaN(right))) return true;
  return isContainer(left) && isContainer(right) && containersEqual(left, right);
}
