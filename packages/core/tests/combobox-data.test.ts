import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { type ComboboxData, type ComboboxValue, parsedComboboxData } from "#/src/combobox-data.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const value: fc.Arbitrary<ComboboxValue> = fc.oneof(
  fc.string(),
  fc.integer(),
  fc.bigInt(),
  fc.boolean(),
);

const entry = fc.oneof(
  value,
  fc.record({ value, label: fc.string(), disabled: fc.boolean() }, { requiredKeys: ["value"] }),
);

const data: fc.Arbitrary<ComboboxData<ComboboxValue>> = fc.array(
  fc.oneof(entry, fc.record({ group: fc.string(), items: fc.array(entry) })),
);

const itemsWritten = (written: ComboboxData<ComboboxValue>) =>
  written.flatMap((each, at) => {
    const inGroup = typeof each === "object" && "group" in each;
    const members = inGroup ? each.items : [each];
    return members.map((member) => {
      const item = typeof member === "object" ? member : { value: member };
      return {
        at,
        group: inGroup ? each.group : undefined,
        value: item.value,
        label: "label" in item ? item.label : `${item.value}`,
        disabled: "disabled" in item ? item.disabled : undefined,
      };
    });
  });

test("the parsed data holds every item once, in order, in its own group, with its value, its label or else its value as text, and its disabled", async (context) => {
  await assertProperty(
    context,
    fc.property(data, (written) => {
      const parsed = parsedComboboxData(written).flatMap((each, at) =>
        ("group" in each ? each.items : [each]).map((item) => ({
          at,
          group: "group" in each ? each.group : undefined,
          value: item.value,
          label: item.label,
          disabled: item.disabled,
        })),
      );
      expect(parsed).toEqual(itemsWritten(written));
    }),
  );
});

test("a group with no item stays, and data that is not given parses to nothing", () => {
  expect(parsedComboboxData([{ group: "Kansai", items: [] }])).toEqual([
    { group: "Kansai", items: [] },
  ]);
  expect([parsedComboboxData(undefined), parsedComboboxData(null)]).toEqual([[], []]);
});
