import { expect, test } from "vite-plus/test";
import {
  assertDistinctValues,
  filteredByLabel,
  optionLabelled,
  withoutPicked,
} from "#/src/options-filter.ts";

const option = (value: string, label: string, disabled = false) => ({ value, label, disabled });

test("a group in which no label has the text is left out", () => {
  const fruit = { group: "Fruit", items: [option("a", "Apple"), option("b", "Banana")] };
  const roots = { group: "Roots", items: [option("c", "Carrot")] };
  expect(filteredByLabel({ options: [fruit, roots], search: " BAN ", limit: 5 })).toEqual([
    { group: "Fruit", items: [option("b", "Banana")] },
  ]);
});

test("the chosen options are left out, those of a group from the group", () => {
  const fruit = { group: "Fruit", items: [option("a", "Apple"), option("b", "Banana")] };
  const carrot = option("c", "Carrot");
  const isPicked = ({ value }: { value: string }) => ["a", "d"].includes(value);
  expect(withoutPicked([fruit, carrot, option("d", "Date")], isPicked)).toEqual([
    { group: "Fruit", items: [option("b", "Banana")] },
    carrot,
  ]);
});

test("an option without a value is refused by name", () => {
  const nameless = JSON.parse('[{ "label": "Apple" }]');
  expect(() => assertDistinctValues(nameless)).toThrow(
    "An option of `data` has no `value`. Give each option a value of its own.",
  );
});

test("a text names the one enabled option of its label, and none when it is empty or two have the label", () => {
  const lookup = (...options: ReturnType<typeof option>[]) =>
    new Map(options.map((each) => [each.value, each]));
  const apple = option("a", "Apple");
  expect(optionLabelled(lookup(apple, option("b", "Apple", true)), " apple ")).toBe(apple);
  expect(optionLabelled(lookup(apple, option("b", "APPLE")), "apple")).toBeUndefined();
  expect(optionLabelled(lookup(apple, option("none", " ")), " ")).toBeUndefined();
});
