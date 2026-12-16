import fc from "fast-check";
import { kindOf } from "#/src/kind-of.ts";
import type { ControlKind, PlainData, PropSpec, Value } from "#/src/spec.ts";

/** A tag the browser runs the text of, so rendering it with words as children throws on the page. */
const runsItsText = "script";
const hexDigit = fc.constantFrom(..."0123456789abcdef".split(""));
const hexColour = fc
  .array(hexDigit, { minLength: 6, maxLength: 6 })
  .map((digits) => `#${digits.join("")}`);
const freeNumber = fc.integer({ min: -50, max: 400 });
const freeLength = fc.constantFrom("1rem", "12px", "2.5em", "calc(1rem + 2px)");
/** A name Solid reads as a function, `ref` or an event handler, so a truthy value under it that is not one throws on the page. */
export const readsItsValueAsAFunction = /^(?:ref|on[A-Z].*)$/;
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
      fc.dictionary(plainKey, scalar, { maxKeys: 3 }),
      fc.array(scalar, { maxLength: 3 }),
    ),
    { maxKeys: 4 },
  ),
  fc.array(scalar, { maxLength: 4 }),
);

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
        return plainData;
      case "fixed":
        return fc.constant(false);
    }
  })();
  return kind.kind === "fixed" ? fc.constant(undefined) : fc.option(given, { nil: undefined });
}

export function valuesOf(specs: readonly PropSpec[], text?: fc.Arbitrary<string>) {
  return fc.record(
    Object.fromEntries(specs.map((spec) => [spec.name, controlValue(kindOf(spec), text)])),
    { requiredKeys: [] },
  );
}
