import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { assertProperty } from "../../../tests/support/properties.ts";
import { refusalOf } from "#/src/entries.ts";
import { kindOf } from "#/src/kind-of.ts";
import {
  controlValue,
  plainKey,
  readsItsValueAsAFunction,
  selectsAnyElement,
  valuesOf,
} from "#/tests/support/values.ts";
import { specsOfEachComponent } from "../../../scripts/story-controls.ts";

test(
  "generated keys never name toString or a key Solid reads as a function",
  { tags: ["rule:code-configurator-prints-renders"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(plainKey, (key) => {
        expect(key).not.toMatch(readsItsValueAsAFunction);
      }),
      { numRuns: 300_000, seed: 1 },
    );
    expect("toString").toMatch(readsItsValueAsAFunction);
  },
);

test(
  "every object generated for a prop that takes any JSON can be turned into text",
  { tags: ["rule:code-configurator-prints-renders"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(controlValue({ kind: "json", entries: undefined }), (value) => {
        for (const given of value === undefined ? [] : [value, ...Object.values(value)]) {
          expect(() => String(given), fc.stringify(given)).not.toThrow();
        }
      }),
      { numRuns: 10_000, seed: 1 },
    );
  },
);

test(
  "a target generated for a component is no selector that takes any element of the page",
  { tags: ["rule:code-configurator-prints-renders"] },
  async (context) => {
    const targets = specsOfEachComponent().Tooltip.filter(({ name }) => name === "target");
    expect(targets).toHaveLength(1);
    await assertProperty(
      context,
      fc.property(valuesOf(targets), ({ target }) => {
        expect(target ?? "").not.toMatch(selectsAnyElement);
      }),
      { numRuns: 10_000, seed: 1 },
    );
    for (const selector of ["&", "*", ":root"]) expect(selector).toMatch(selectsAnyElement);
  },
);

const partProps = Object.entries(specsOfEachComponent()).flatMap(([component, specs]) =>
  specs.flatMap(({ entries, ...spec }) =>
    entries === undefined
      ? []
      : [{ named: `${component}'s ${spec.name}`, entries, kind: kindOf({ ...spec, entries }) }],
  ),
);

test(
  "the control takes every value generated for a prop that takes an element's props",
  { tags: ["rule:configurator-draws-prop-control"] },
  async (context) => {
    expect(partProps.map(({ named }) => named)).toContain("Input's rightSectionProps");
    for (const { named, entries, kind } of partProps) {
      await assertProperty(
        context,
        fc.property(controlValue(kind), (value) => {
          if (value !== undefined) expect(refusalOf(entries, value), named).toBeUndefined();
        }),
      );
    }
  },
);

test(
  "every prop that takes an object and is not shared by all components says what its type takes, so no value generated for it is any JSON",
  { tags: ["rule:code-configurator-prints-renders"] },
  () => {
    const objects = Object.entries(specsOfEachComponent()).flatMap(([component, specs]) =>
      specs.flatMap(({ name, control, shared, entries, shape }) =>
        control !== false && control.type === "object" && !shared
          ? [
              {
                named: `${component}'s ${name}`,
                isRead: entries !== undefined || shape !== undefined,
              },
            ]
          : [],
      ),
    );

    expect(objects.map(({ named }) => named)).toContain("TimePicker's amPmLabels");
    expect(objects.filter(({ isRead }) => !isRead)).toEqual([]);
  },
);

test(
  "a prop that takes an element's props refuses a list, a name the element does not have and a value the name does not take",
  { tags: ["rule:configurator-draws-prop-control"] },
  () => {
    const [part] = partProps;
    const refusal = (value: unknown) => refusalOf(part?.entries ?? {}, value);

    expect(refusal([])).toBe("Write a JSON object.");
    expect(refusal({ root: {} })).toBe('This prop takes no "root".');
    expect(refusal({ title: {} })).toBe('"title" does not take {}.');
    expect(refusal({ title: null })).toBe('"title" does not take null.');
    expect(refusal({ onClick: "x" })).toBe('This prop takes no "onClick".');
    expect(refusal({ title: "User name", "data-x": 1, style: { color: "red" } })).toBeUndefined();
  },
);
