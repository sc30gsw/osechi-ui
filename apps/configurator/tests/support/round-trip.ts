import fc from "fast-check";
import { contentProp, elementOf } from "#/src/element.ts";
import type { ConfiguratorInput, Element } from "#/src/spec.ts";
import { valuesOf } from "#/tests/support/values.ts";

/** Where the round trip writes each printed snippet, inside the package so it resolves the library. */
export const snippetDirectory = ".round-trip";

/** Runs per component, as many in the browser as on the server. */
export const runsPerComponent = 50;

const pairedIds = /\b(id|for|aria-controls|aria-labelledby|aria-describedby)="([^"]*)"/g;
const hydrationKey = /\s(?:data-hk|_hk)=(?:"[^"]*"|[^\s>]*)/g;

/**
 * The markup with each id the component made for itself numbered by where it first appears, and
 * the server's hydration keys left out, so two renders of the same element compare equal.
 */
export function normalised(html: string): string {
  const ids = new Map<string, string>();
  const named = (id: string) => {
    const known = ids.get(id) ?? `id-${ids.size}`;
    ids.set(id, known);
    return known;
  };
  return html
    .replace(hydrationKey, "")
    .replace(
      pairedIds,
      (_, attribute: string, value: string) =>
        `${attribute}="${value.split(" ").map(named).join(" ")}"`,
    );
}

/** Generated elements of a component: values for its props, each set or not, and text content where it starts with some. */
export function elementsOf(input: ConfiguratorInput): fc.Arbitrary<Element> {
  return fc
    .record({
      values: valuesOf(input.props),
      children:
        typeof input.initial[contentProp] === "string"
          ? fc.option(fc.string({ minLength: 1, maxLength: 20 }), { nil: undefined })
          : fc.constant(undefined),
    })
    .map(({ values, children }) =>
      elementOf(input, {
        ...input.initial,
        ...values,
        ...(children === undefined ? {} : { children }),
      }),
    );
}
