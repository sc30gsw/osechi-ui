import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Autocomplete, createAutocomplete } from "#/dist/index.js";

const fieldOf = (html: string) => /<input[^>]*role="combobox"[^>]*>/.exec(html)?.[0] ?? "";

test("the server renders the text once in the field, under the field's own name, and no hidden input", () => {
  const html = renderToString(() => (
    <Autocomplete name="city" label="City" defaultValue="Nagoya" data={["Tokyo"]} />
  ));
  expect(fieldOf(html).match(/ value="Nagoya"/g)).toHaveLength(1);
  expect(fieldOf(html)).toContain('name="city"');
  expect(fieldOf(html)).toContain('aria-expanded="false"');
  expect(html).not.toContain('type="hidden"');
});

test("the server renders the text a store keeps", () => {
  const html = renderToString(() => (
    <Autocomplete store={createAutocomplete({ defaultValue: "Osaka" })} data={["Tokyo"]} />
  ));
  expect(fieldOf(html)).toContain(' value="Osaka"');
});

test("two options of one value are refused, also when a filter of the app hides them", () => {
  expect(() =>
    renderToString(() => <Autocomplete data={["Tokyo", "Tokyo"]} filter={() => []} />),
  ).toThrow('Two options of `data` have the value "Tokyo"');
});
