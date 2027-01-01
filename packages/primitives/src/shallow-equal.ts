const isSame = (one: unknown, other: unknown) =>
  one === other || (Number.isNaN(one) && Number.isNaN(other));

const isObject = (value: unknown): value is object => Object(value) === value;

/**
 * Whether two values are the same, or two objects or lists have the same keys with the same values,
 * one level deep. `NaN` is the same as `NaN`. Give it as the `equals` of a signal that holds a
 * plain object or a list, so that an equal one runs nothing again. A `Map`, a `Set` and a `Date`
 * have no keys to compare, so two of them always count as equal.
 *
 * ```ts
 * shallowEqual({ a: 1 }, { a: 1 }); // true
 * shallowEqual({ a: {} }, { a: {} }); // false
 * ```
 */
export function shallowEqual(one: unknown, other: unknown): boolean {
  if (isSame(one, other)) return true;
  if (!isObject(one) || !isObject(other)) return false;
  const entries = Object.entries(one);
  return (
    entries.length === Object.keys(other).length &&
    entries.every(
      ([key, value]) => Object.hasOwn(other, key) && isSame(value, Reflect.get(other, key)),
    )
  );
}
