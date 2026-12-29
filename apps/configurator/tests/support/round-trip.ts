import * as fc from "fast-check";
import { contentProp, elementOf } from "#/src/element.ts";
import type { ConfiguratorInput, Element } from "#/src/spec.ts";
import { valuesOf } from "#/tests/support/values.ts";

export const snippetDirectory = ".round-trip";

export const runsPerComponent = 50;

export const generatedIdPrefix = "generatedOnTheServer";

const pairedIds = /\b(id|for|aria-controls|aria-labelledby|aria-describedby)="([^"]*)"/g;
const hydrationKey = /\s(?:data-hk|_hk)=(?:"[^"]*"|[^\s>]*)/g;
const anchorName = /--ui-anchor-\d+/g;
const generatedName = new RegExp(
  String.raw`(?<=\sname=")(?:cl-\d+|${generatedIdPrefix}[0-9A-Za-z]*)(?=")`,
  "g",
);
const containerScope = /(?<=\bsx-[\w-]*)-c(cl-\d+|[0-9A-Za-z]+)-(\d+)(?![\w-])/g;

export function normalised(html: string): string {
  const ids = new Map<string, string>();
  const named = (id: string) => {
    const known = ids.get(id) ?? `id-${ids.size}`;
    ids.set(id, known);
    return known;
  };
  const scopes = new Map<string, string>();
  const scoped = (scope: string) => {
    const known = scopes.get(scope) ?? `scope-${scopes.size}`;
    scopes.set(scope, known);
    return known;
  };
  const anchors = new Map<string, string>();
  const anchored = (name: string) => {
    const known = anchors.get(name) ?? `--ui-anchor-${anchors.size}`;
    anchors.set(name, known);
    return known;
  };
  return html
    .replace(hydrationKey, "")
    .replace(anchorName, anchored)
    .replace(generatedName, named)
    .replace(containerScope, (_, scope: string, slot: string) => `-c${scoped(scope)}-${slot}`)
    .replace(
      pairedIds,
      (_, attribute: string, value: string) =>
        `${attribute}="${value.split(" ").map(named).join(" ")}"`,
    );
}

export function selectsThePage(target: unknown): boolean {
  if (typeof target !== "string" || typeof document === "undefined") return false;
  try {
    return document.documentElement.matches(target);
  } catch {
    return false;
  }
}

export function elementsOf(input: ConfiguratorInput): fc.Arbitrary<Element> {
  return fc
    .record({
      values: valuesOf(input.props).filter(({ target }) => !selectsThePage(target)),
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
