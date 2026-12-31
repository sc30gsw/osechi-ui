import { isRecord } from "#/src/box-mod.ts";

/**
 * `Object.keys` with the type of the object's own keys.
 *
 * @public
 */
export function keys<Given extends object>(object: Given): (keyof Given)[] {
  return Object.keys(object) as (keyof Given)[];
}

type UndefinedKey<Given> = {
  [Key in keyof Given]-?: undefined extends Given[Key] ? Key : never;
}[keyof Given];

/** @public */
export type FilteredProps<Given extends object> = Omit<Given, UndefinedKey<Given>> & {
  [Key in UndefinedKey<Given>]?: Exclude<Given[Key], undefined>;
};

/**
 * The object without the keys whose value is `undefined`. A `null` stays. It reads every key once, so give it the props of a component inside a memo or in the JSX.
 *
 * @public
 */
export function filterProps<Given extends object>(props: Given): FilteredProps<Given> {
  return Object.fromEntries(
    Object.entries(props).filter(([, value]) => value !== undefined),
  ) as FilteredProps<Given>;
}

function isPlain(value: unknown): value is Readonly<Record<string, unknown>> {
  if (!isRecord(value)) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === null || Object.getPrototypeOf(prototype) === null;
}

function merged(target: unknown, source: unknown): unknown {
  if (!isRecord(target)) return source;
  if (!isRecord(source)) return { ...target };
  const written = Object.entries(source).map(([key, value]) => {
    const before = Object.hasOwn(target, key) ? target[key] : undefined;
    return [key, isPlain(before) && isPlain(value) ? merged(before, value) : value] as const;
  });
  return { ...target, ...Object.fromEntries(written) };
}

/**
 * A new object with the keys of both. The source wins, and where both hold a plain object, the two are merged in the same way. Under a key, a list, a date and an instance of a class replace what was there as a whole, and so does `undefined`.
 *
 * ```ts
 * deepMerge({ a: 1, b: { c: 2 } }, { b: { d: 3 } }); // { a: 1, b: { c: 2, d: 3 } }
 * ```
 *
 * @public
 */
export function deepMerge<Target extends object, Source extends object>(
  target: Target,
  source: Source,
): Omit<Target, keyof Source> & Source {
  return merged(target, source) as Omit<Target, keyof Source> & Source;
}
