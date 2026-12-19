import { merge, omit } from "solid-js";
import {
  ariaKey,
  ariaName,
  asciiLowercase,
  givenUnder,
  isWritten,
  unwritable,
} from "#/src/part-attributes.ts";
import { handledKeys, type PartAttributes } from "#/src/part-props.ts";

const handled = new Set<PropertyKey>(handledKeys);

type OwnershipOptions = {
  readonly own?: PartAttributes;
  readonly owns?: (key: PropertyKey) => boolean;
};

type RootShape = {
  readonly givenAFunction: () => boolean;
  readonly wrapsAComponent: () => boolean;
};

type Ownership = {
  readonly own: PartAttributes;
  readonly owned: (key: PropertyKey) => boolean;
  readonly over: (under: object) => object;
  readonly withoutKept: (attributes: PartAttributes) => PartAttributes;
};

function keptOver(
  under: object,
  kept: object,
  ownsAria: (key: string) => boolean,
  converted: (key: PropertyKey) => boolean,
  fallsBack: (key: PropertyKey) => boolean,
): object {
  const writtenValue = (key: string): unknown => {
    const value: unknown = Reflect.get(kept, key);
    return ownsAria(key) && !isWritten(value) ? undefined : value;
  };
  const written = (key: string, name: string): unknown =>
    (converted(key) ? givenUnder(kept, name) : writtenValue(key)) ?? Reflect.get(under, name);
  return merge(
    under,
    () =>
      Object.defineProperties(
        {},
        Object.fromEntries(
          Object.keys(kept)
            .filter(fallsBack)
            .map((key) => {
              const name = converted(key) ? ariaName(key) : key;
              return [
                name,
                { enumerable: true, configurable: true, get: () => written(key, name) },
              ];
            }),
        ),
      ),
    omit(kept, fallsBack),
  );
}

export function ownershipOf(
  rest: Readonly<Record<string, unknown>>,
  options: OwnershipOptions | undefined,
  root: RootShape,
): Ownership {
  const own = options?.own ?? {};
  const ownNames = new Set(Object.keys(own).map(asciiLowercase));
  const owned = (key: PropertyKey) =>
    options?.owns?.(typeof key === "string" ? ariaName(key) : key) === true ||
    (typeof key === "string" &&
      !root.givenAFunction() &&
      !Object.hasOwn(own, ariaName(key)) &&
      ownNames.has(asciiLowercase(key)));
  const kept = omit(rest, (key) => handled.has(key) || unwritable(key) || owned(key));
  const converted = (key: PropertyKey) =>
    typeof key === "string" && ariaKey.test(key) && !root.wrapsAComponent();
  const fallsBack = (key: PropertyKey) =>
    converted(key) ||
    (typeof key === "string" && (Object.hasOwn(own, key) || key.startsWith("data-")));
  return {
    own,
    owned,
    over: (under) =>
      keptOver(
        under,
        kept,
        (key) => ariaKey.test(key) && Object.hasOwn(own, key),
        converted,
        fallsBack,
      ),
    withoutKept: (attributes) => {
      const props = new Set(Object.keys(kept).map(asciiLowercase));
      return Object.fromEntries(
        Object.entries(attributes).filter(([key]) => !props.has(asciiLowercase(key))),
      );
    },
  };
}
