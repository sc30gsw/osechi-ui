import { ChildProperties } from "@solidjs/web";
import { isAttributeName, isRecord } from "#/src/box-mod.ts";
import {
  type CarriedStyling,
  carriersOf,
  type StylesApiInput,
  type WrappedTheme,
} from "#/src/carried-styling.ts";
import { handledKeys, type PartAttributes } from "#/src/part-props.ts";

export const unwritable = (key: PropertyKey) => typeof key === "string" && !isAttributeName(key);

export const asciiLowercase = (name: string) =>
  name.replace(/[A-Z]/g, (upper) => upper.toLowerCase());

export const ariaKey = /^aria-/i;

export const ariaName = (key: string) => (ariaKey.test(key) ? asciiLowercase(key) : key);

export const ariaValue = <Value>(key: string, value: Value): Value | string =>
  typeof value === "boolean" && ariaKey.test(key) ? String(value) : value;

export const isWritten = (value: unknown) =>
  typeof value === "string" || typeof value === "number" || typeof value === "boolean";

const writtenAsAProperty = (key: string) =>
  ChildProperties.has(key) || key === "ref" || key.startsWith("prop:") || /^on[A-Z]/.test(key);

export function givenUnder(from: unknown, name: string): unknown {
  if (!isRecord(from)) return undefined;
  const key = ariaKey.test(name)
    ? Object.keys(from).findLast((given) => ariaName(given) === name && isWritten(from[given]))
    : isWritten(from[name])
      ? name
      : undefined;
  return key === undefined ? undefined : ariaValue(key, from[key]);
}

export function unlessGivenOnRoot<Value>(
  props: StylesApiInput,
  name: string,
  value: Value,
): Value | undefined {
  return givenUnder(props.attributes?.root, name) === undefined ? value : undefined;
}

export const nothingRefused = () => false;

export function givenAttributes(
  from: StylesApiInput,
  name: string,
  refused: (key: PropertyKey) => boolean,
): PartAttributes {
  const attributes = from.attributes?.[name];
  if (!isRecord(attributes)) return {};
  return Object.fromEntries(
    Object.entries(attributes)
      .filter(
        ([key, value]) =>
          !unwritable(key) && !writtenAsAProperty(key) && !refused(key) && isWritten(value),
      )
      .map(([key, value]) => [ariaName(key), ariaValue(key, value)]),
  );
}

export function carriedAttributes(
  carried: CarriedStyling | undefined,
  name: string,
  refused: (key: PropertyKey) => boolean,
): PartAttributes {
  return Object.fromEntries(
    carriersOf(carried, name).flatMap((as) =>
      Object.entries(givenAttributes(as.from, as.as, refused)),
    ),
  );
}

export function dataOf(attributes: PartAttributes): PartAttributes {
  return Object.fromEntries(Object.entries(attributes).filter(([key]) => key.startsWith("data-")));
}

function joinedPart(under: object, over: object): Readonly<Record<string, unknown>> {
  const winning = Object.entries(over).filter(([, value]) => isWritten(value));
  const replaced = new Set(winning.map(([key]) => asciiLowercase(key)));
  const kept = Object.entries(under).filter(([key]) => !replaced.has(asciiLowercase(key)));
  return Object.fromEntries([...kept, ...winning]);
}

export function joinedAttributes(
  under: Readonly<Record<string, unknown>>,
  over: Readonly<Record<string, unknown>>,
): Readonly<Record<string, unknown>> {
  const partOf = (given: unknown) => (isRecord(given) ? given : {});
  return Object.fromEntries(
    Object.keys({ ...under, ...over }).map((name) => [
      name,
      joinedPart(partOf(under[name]), partOf(over[name])),
    ]),
  );
}

/** The props that write attributes on a part of a component of the library, beside the ones its theme entry gives. Its own `attributes` prop would take their place. */
export function besideTheTheme(attributes: Readonly<Record<string, object>>): {
  readonly wrappedTheme: WrappedTheme;
} {
  return { wrappedTheme: { attributes } };
}

const handled = new Set<string>(handledKeys);

export function givenToAComponent(attributes: PartAttributes): object {
  const entries = Object.entries(attributes);
  const read = entries.filter(([key]) => handled.has(key));
  if (read.length === 0) return attributes;
  return {
    ...Object.fromEntries(entries.filter(([key]) => !handled.has(key))),
    wrappedTheme: { rootAttributes: Object.fromEntries(read) },
  };
}
