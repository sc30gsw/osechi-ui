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
  fallbackName: (key: PropertyKey) => string | undefined,
  wrapsAComponent: () => boolean,
): object {
  return merge(
    under,
    () =>
      Object.defineProperties(
        {},
        Object.fromEntries(
          Object.keys(kept).flatMap((key) => {
            const name = fallbackName(key);
            if (name === undefined) return [];
            const get = () => {
              if (wrapsAComponent()) {
                const value: unknown = Reflect.get(kept, name);
                return isWritten(value) ? value : Reflect.get(under, name);
              }
              return givenUnder(kept, name) ?? Reflect.get(under, name);
            };
            return [[name, { enumerable: true, configurable: true, get }]];
          }),
        ),
      ),
    omit(kept, (key) => fallbackName(key) !== undefined),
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
  const fallbackName = (key: PropertyKey): string | undefined => {
    if (typeof key !== "string") return undefined;
    if (ariaKey.test(key)) return root.wrapsAComponent() ? key : ariaName(key);
    return Object.hasOwn(own, key) || key.startsWith("data-") ? key : undefined;
  };
  return {
    own,
    owned,
    over: (under) => keptOver(under, kept, fallbackName, root.wrapsAComponent),
    withoutKept: (attributes) => {
      const names = new Set(Object.keys(attributes).map(asciiLowercase));
      const props = new Set(
        Object.keys(kept)
          .filter((key) => names.has(asciiLowercase(key)) && isWritten(Reflect.get(kept, key)))
          .map(asciiLowercase),
      );
      return Object.fromEntries(
        Object.entries(attributes).filter(([key]) => !props.has(asciiLowercase(key))),
      );
    },
  };
}
