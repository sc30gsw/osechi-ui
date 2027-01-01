import * as fc from "fast-check";
import { kindOf } from "#/src/kind-of.ts";
import { anyRest } from "#/src/entries.ts";
import type { ControlKind, Entries, Entry, PlainData, PropSpec, Shape, Value } from "#/src/spec.ts";

const runsItsText = "script";
const hexDigit = fc.constantFrom(..."0123456789abcdef".split(""));
const hexColour = fc
  .array(hexDigit, { minLength: 6, maxLength: 6 })
  .map((digits) => `#${digits.join("")}`);
const freeNumber = fc.integer({ min: -50, max: 400 });
const freeLength = fc.constantFrom("1rem", "12px", "2.5em", "calc(1rem + 2px)");
export const readsItsValueAsAFunction = /^(?:ref|on[A-Z].*|toString)$/;
export const selectsAnyElement = /[&*:]/;
export const plainKey = fc.oneof(
  fc.string({ maxLength: 8 }).filter((text) => !readsItsValueAsAFunction.test(text)),
  fc.constantFrom("root", "__proto__", "a-b"),
);
const scalar = fc.oneof(
  fc.string({ maxLength: 12 }),
  fc.integer({ min: -1000, max: 1000 }),
  fc.boolean(),
  fc.constant(null),
);
const plainData: fc.Arbitrary<PlainData> = fc.oneof(
  fc.dictionary(
    plainKey,
    fc.oneof(
      scalar,
      fc.dictionary(plainKey, scalar, { maxKeys: 3, noNullPrototype: true }),
      fc.array(scalar, { maxLength: 3 }),
    ),
    { maxKeys: 4, noNullPrototype: true },
  ),
  fc.array(scalar, { maxLength: 4 }),
);

const word = fc
  .array(fc.constantFrom(..."abcxyz".split("")), { minLength: 1, maxLength: 6 })
  .map((letters) => letters.join(""));
const objectsTaken: Readonly<Record<string, fc.Arbitrary<PlainData>>> = {
  class: fc.oneof(
    fc.dictionary(word, fc.boolean(), { maxKeys: 3 }),
    fc.array(fc.oneof(word, fc.boolean(), fc.constant(null)), { maxLength: 3 }),
  ),
  style: fc.record(
    {
      color: fc.constantFrom("red", "var(--osechi-color-text)"),
      "padding-inline-start": freeLength,
      "z-index": fc.integer({ min: -5, max: 5 }),
      "--own": fc.oneof(word, freeNumber),
    },
    { requiredKeys: [] },
  ),
};

function entryValue(name: string, { literals, open }: Entry): fc.Arbitrary<Value | null> {
  const objects = objectsTaken[name];
  return fc.oneof(
    ...(literals.length === 0 ? [] : [fc.constantFrom(...literals)]),
    ...(open === "text" || open === "text-or-number" ? [fc.string({ maxLength: 12 })] : []),
    ...(open === "number" || open === "text-or-number" ? [freeNumber] : []),
    ...(objects === undefined ? [] : [objects]),
  );
}

function entriesValue(entries: Entries): fc.Arbitrary<PlainData> {
  const entry = fc.oneof(
    ...Object.entries(entries).map(([key, given]) => {
      const name = key.endsWith(anyRest)
        ? word.map((rest) => key.slice(0, -anyRest.length) + rest)
        : fc.constant(key);
      return fc.tuple(name, entryValue(key, given));
    }),
  );
  const joinedLook = fc.constantFrom(...Object.keys(objectsTaken)).chain((name) => {
    const given = entries[name];
    return given === undefined ? entry : fc.tuple(fc.constant(name), entryValue(name, given));
  });
  return fc
    .uniqueArray(fc.oneof(entry, joinedLook), { selector: ([name]) => name, maxLength: 4 })
    .map((given) => Object.fromEntries(given));
}

export function shapeValue(shape: Shape): fc.Arbitrary<Value | null> {
  switch (shape.kind) {
    case "one-of":
      return fc.constantFrom(...shape.literals);
    case "text":
      return fc.string({ maxLength: 12 });
    case "number":
      return freeNumber;
    case "list":
      return fc.array(shapeValue(shape.of), { maxLength: 4 });
    case "either":
      return fc.oneof(...shape.shapes.map(shapeValue));
    case "object": {
      const named = fc.record(
        Object.fromEntries(
          Object.entries(shape.members).map(([name, member]) => [name, shapeValue(member)]),
        ),
        { requiredKeys: [...shape.required], noNullPrototype: true },
      );
      return shape.rest === undefined
        ? named
        : fc
            .tuple(
              fc.dictionary(word, shapeValue(shape.rest), { maxKeys: 3, noNullPrototype: true }),
              named,
            )
            .map(([others, own]) => ({ ...others, ...own }));
    }
  }
}

function valueOfProp(spec: PropSpec, text: fc.Arbitrary<string>) {
  const { shape } = spec;
  return shape === undefined
    ? controlValue(kindOf(spec), text)
    : fc.option(shapeValue(shape), { nil: undefined });
}

export function controlValue(kind: ControlKind, text = fc.string({ maxLength: 24 })) {
  const given = ((): fc.Arbitrary<Value> => {
    switch (kind.kind) {
      case "switch":
        return fc.boolean();
      case "segmented":
      case "select":
        return fc.constantFrom(...kind.options.filter((option) => option !== runsItsText));
      case "scale": {
        const free =
          kind.free === "number"
            ? [freeNumber]
            : kind.free === false
              ? []
              : [freeNumber, freeLength];
        return fc.oneof(fc.constantFrom(...kind.steps), ...free);
      }
      case "color":
        return fc.oneof(
          fc.constantFrom(...kind.palettes),
          fc
            .tuple(fc.constantFrom(...kind.palettes), fc.constantFrom(...kind.shades))
            .map(([palette, shade]) => `${palette}.${shade}`),
          hexColour,
        );
      case "text":
        return text;
      case "number":
        return freeNumber;
      case "json":
        return kind.entries === undefined ? plainData : entriesValue(kind.entries);
      case "fixed":
        return fc.constant(false);
    }
  })();
  return kind.kind === "fixed" ? fc.constant(undefined) : fc.option(given, { nil: undefined });
}

const fewCalendarPages = fc.option(fc.integer({ min: -1, max: 4 }), { nil: undefined });
const fewPartsOfAStar = fc.option(fc.integer({ min: -1, max: 4 }), { nil: undefined });
const costlyToDraw: Readonly<Record<string, fc.Arbitrary<Value | undefined>>> = {
  numberOfColumns: fewCalendarPages,
  fractions: fewPartsOfAStar,
};

export function valuesOf(
  specs: readonly PropSpec[],
  text: fc.Arbitrary<string> = fc.string({ maxLength: 24 }),
) {
  const textOf = (name: string) =>
    name === "target" ? text.filter((selector) => !selectsAnyElement.test(selector)) : text;
  return fc.record(
    Object.fromEntries(
      specs.map((spec) => [
        spec.name,
        costlyToDraw[spec.name] ?? valueOfProp(spec, textOf(spec.name)),
      ]),
    ),
    { requiredKeys: [] },
  );
}
