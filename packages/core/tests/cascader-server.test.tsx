import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Cascader } from "#/dist/index.js";

const places = [{ value: "asia", label: "Asia", children: [{ value: "jp", label: "Japan" }] }];

const fieldOf = (html: string) => /<input[^>]*role="combobox"[^>]*>/.exec(html)?.[0] ?? "";

test("the server renders the path of the value once in the field, and its values in the hidden input", () => {
  const html = renderToString(() => (
    <Cascader name="place" label="Place" defaultValue={["asia", "jp"]} data={places} />
  ));
  expect(fieldOf(html).match(/ value="Asia \/ Japan"/g)).toHaveLength(1);
  expect(html).toMatch(/<input[^>]*type="hidden"[^>]*value="asia,jp"/);
  expect(fieldOf(html)).toContain('aria-expanded="false"');
});

test("the server refuses two options side by side with one value", () => {
  expect(() => renderToString(() => <Cascader data={[{ value: "a" }, { value: "a" }]} />)).toThrow(
    'the value "a"',
  );
});
